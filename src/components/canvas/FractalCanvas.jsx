import { useEffect, useLayoutEffect, useRef } from 'react'
import { initializeCanvas } from '../../engine/canvas.js'
import { renderCanvas } from '../../engine/renderer.js'
import { createEscapeTimeRenderer } from '../../generators/fractals/fractalPixels.js'
import { useCanvasViewport } from '../../hooks/useCanvasViewport.js'
import {
  getCanvasPixelRatio,
  getFractalRenderDimensions,
} from '../../utils/renderQuality.js'
import {
  clampFractalCenter,
  getFractalDragDimensions,
  getFractalOverscanDimensions,
  getFractalPanDelta,
  getFractalSpans,
  getPreviewLayerPlacement,
} from '../../utils/fractalPan.js'

const FALLBACK_ROWS_PER_FRAME = 8
const OVERSCAN_SPAN_SCALE = 2.4
const DRAG_SPAN_SCALE = 1.35
const FALLBACK_DRAG_PIXEL_BUDGET = 22_000
const FALLBACK_DRAG_INTERVAL_MS = 80
let nextJobId = 1

function createLayerSignature({
  fractalType,
  width,
  height,
  parameters,
  colors,
  background,
}) {
  return JSON.stringify({
    fractalType,
    width,
    height,
    zoom: parameters.zoom,
    iterations: parameters.iterations,
    constantReal: parameters.constantReal ?? null,
    constantImag: parameters.constantImag ?? null,
    colors,
    background,
  })
}

function pixelsToLayerCanvas(pixels, renderWidth, renderHeight, existingCanvas = null) {
  const buffer = existingCanvas || document.createElement('canvas')
  buffer.width = renderWidth
  buffer.height = renderHeight
  const bufferContext = buffer.getContext('2d')
  if (!bufferContext) throw new Error('Unable to create the fractal pixel buffer.')
  const image = bufferContext.createImageData(renderWidth, renderHeight)
  image.data.set(pixels)
  bufferContext.putImageData(image, 0, 0)
  return buffer
}

function FractalCanvas({
  width,
  height,
  background,
  zoom,
  generator,
  parameters,
  colors,
  seed,
  quality,
  onPan,
  onStatusChange,
  onError,
}) {
  const canvasRef = useRef(null)
  const { measureRef, viewport } = useCanvasViewport()
  const dragRef = useRef(null)
  const previewFrameRef = useRef(0)
  const onPanRef = useRef(onPan)
  const lastFullLayerRef = useRef(null)
  const overscanLayerRef = useRef(null)
  const dragLayerRef = useRef(null)
  const previewWorkerRef = useRef(null)
  const workerUnavailableRef = useRef(false)
  const previewJobsRef = useRef(new Map())
  const dragJobInFlightRef = useRef(false)
  const dragJobQueuedRef = useRef(false)
  const dragSessionRef = useRef(0)
  const overscanTokenRef = useRef(0)
  const lastFallbackDragTimeRef = useRef(0)
  const liveConfigRef = useRef({
    width,
    height,
    background,
    generator,
    parameters,
    colors,
    quality,
  })
  const canPan = generator.id === 'mandelbrot' || generator.id === 'julia'

  useLayoutEffect(() => {
    onPanRef.current = onPan
    liveConfigRef.current = {
      width,
      height,
      background,
      generator,
      parameters,
      colors,
      quality,
    }
  }, [background, colors, generator, height, onPan, parameters, quality, width])

  useEffect(() => () => {
    window.cancelAnimationFrame(previewFrameRef.current)
    previewWorkerRef.current?.terminate()
    previewWorkerRef.current = null
    previewJobsRef.current.clear()
  }, [])

  function getPreviewWorker() {
    if (workerUnavailableRef.current || typeof Worker === 'undefined') return null
    if (previewWorkerRef.current) return previewWorkerRef.current

    try {
      const workerUrl = new URL('../../generators/fractals/fractalWorker.js', import.meta.url)
      const worker = new Worker(workerUrl, { type: 'module' })
      worker.onmessage = (event) => {
        const handler = previewJobsRef.current.get(event.data.jobId)
        if (!handler) return
        previewJobsRef.current.delete(event.data.jobId)
        handler(event.data.pixels)
      }
      worker.onerror = (event) => {
        event.preventDefault()
        workerUnavailableRef.current = true
        previewWorkerRef.current?.terminate()
        previewWorkerRef.current = null
        previewJobsRef.current.clear()
        dragJobInFlightRef.current = false
        dragJobQueuedRef.current = false
      }
      previewWorkerRef.current = worker
      return worker
    } catch {
      workerUnavailableRef.current = true
      return null
    }
  }

  function compositePreview(viewCenterReal, viewCenterImag) {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d', { alpha: false })
    if (!context) return

    const cfg = liveConfigRef.current
    const signature = createLayerSignature({
      fractalType: cfg.generator.id,
      width: cfg.width,
      height: cfg.height,
      parameters: cfg.parameters,
      colors: cfg.colors,
      background: cfg.background,
    })
    const { spanX: viewSpanX, spanY: viewSpanY } = getFractalSpans({
      width: cfg.width,
      height: cfg.height,
      zoom: cfg.parameters.zoom,
      fractalType: cfg.generator.id,
    })

    context.save()
    context.setTransform(canvas.width / cfg.width, 0, 0, canvas.height / cfg.height, 0, 0)
    context.fillStyle = cfg.background || '#111318'
    context.fillRect(0, 0, cfg.width, cfg.height)

    const layers = [
      overscanLayerRef.current,
      dragLayerRef.current,
      lastFullLayerRef.current,
    ]
    for (const layer of layers) {
      if (!layer || layer.signature !== signature) continue
      const { dx, dy, dw, dh } = getPreviewLayerPlacement({
        layerCenterReal: layer.centerReal,
        layerCenterImag: layer.centerImag,
        layerSpanX: layer.spanX,
        layerSpanY: layer.spanY,
        viewCenterReal,
        viewCenterImag,
        viewSpanX,
        viewSpanY,
        width: cfg.width,
        height: cfg.height,
      })
      context.drawImage(layer.canvas, dx, dy, dw, dh)
    }

    context.restore()
  }

  function scheduleComposite(viewCenterReal, viewCenterImag) {
    if (previewFrameRef.current) return
    previewFrameRef.current = window.requestAnimationFrame(() => {
      previewFrameRef.current = 0
      const drag = dragRef.current
      if (!drag) return
      compositePreview(drag.currentCenterReal, drag.currentCenterImag)
    })
    // Keep parameters referenced cleanly if drag ended synchronously.
    void viewCenterReal
    void viewCenterImag
  }

  function scheduleOverscanCache(signature, renderParameters, fractalType, targetWidth, targetHeight, targetColors, targetBackground, targetQuality) {
    if (dragRef.current) return
    const worker = getPreviewWorker()
    if (!worker) return

    const overscanToken = overscanTokenRef.current + 1
    overscanTokenRef.current = overscanToken
    const dimensions = getFractalOverscanDimensions(targetWidth, targetHeight, targetQuality)
    const { spanX, spanY } = getFractalSpans({
      width: targetWidth,
      height: targetHeight,
      zoom: renderParameters.zoom,
      fractalType,
      spanScale: OVERSCAN_SPAN_SCALE,
    })
    const jobId = nextJobId
    nextJobId += 1

    previewJobsRef.current.set(jobId, (pixels) => {
      if (overscanTokenRef.current !== overscanToken) return
      try {
        const buffer = pixelsToLayerCanvas(
          pixels,
          dimensions.width,
          dimensions.height,
          overscanLayerRef.current?.canvas || null,
        )
        overscanLayerRef.current = {
          canvas: buffer,
          centerReal: renderParameters.centerReal,
          centerImag: renderParameters.centerImag,
          spanX,
          spanY,
          signature,
        }
      } catch (error) {
        console.warn('Unable to cache fractal overscan layer.', error)
      }
    })

    worker.postMessage({
      jobId,
      width: dimensions.width,
      height: dimensions.height,
      parameters: renderParameters,
      fractalType,
      colors: targetColors,
      background: targetBackground,
      spanScale: OVERSCAN_SPAN_SCALE,
    })
  }

  function dispatchDragRender() {
    const drag = dragRef.current
    if (!drag) {
      dragJobInFlightRef.current = false
      dragJobQueuedRef.current = false
      return
    }

    const cfg = liveConfigRef.current
    const signature = createLayerSignature({
      fractalType: cfg.generator.id,
      width: cfg.width,
      height: cfg.height,
      parameters: cfg.parameters,
      colors: cfg.colors,
      background: cfg.background,
    })
    const dragParameters = {
      ...cfg.parameters,
      centerReal: drag.currentCenterReal,
      centerImag: drag.currentCenterImag,
    }
    const { spanX, spanY } = getFractalSpans({
      width: cfg.width,
      height: cfg.height,
      zoom: cfg.parameters.zoom,
      fractalType: cfg.generator.id,
      spanScale: DRAG_SPAN_SCALE,
    })

    const worker = getPreviewWorker()
    if (!worker) {
      const now = performance.now()
      if (now - lastFallbackDragTimeRef.current < FALLBACK_DRAG_INTERVAL_MS) return
      lastFallbackDragTimeRef.current = now

      const scale = Math.min(
        1,
        Math.sqrt(FALLBACK_DRAG_PIXEL_BUDGET / Math.max(1, cfg.width * cfg.height)),
      )
      const renderWidth = Math.max(1, Math.floor(cfg.width * scale))
      const renderHeight = Math.max(1, Math.floor(cfg.height * scale))
      const pixels = new Uint8ClampedArray(renderWidth * renderHeight * 4)
      const renderRows = createEscapeTimeRenderer({
        width: renderWidth,
        height: renderHeight,
        parameters: dragParameters,
        fractalType: cfg.generator.id,
        colors: cfg.colors,
        background: cfg.background,
        spanScale: DRAG_SPAN_SCALE,
      })
      renderRows(pixels, 0, renderHeight)
      dragLayerRef.current = {
        canvas: pixelsToLayerCanvas(
          pixels,
          renderWidth,
          renderHeight,
          dragLayerRef.current?.canvas || null,
        ),
        centerReal: dragParameters.centerReal,
        centerImag: dragParameters.centerImag,
        spanX,
        spanY,
        signature,
      }
      if (dragRef.current) {
        compositePreview(dragRef.current.currentCenterReal, dragRef.current.currentCenterImag)
      }
      return
    }

    if (dragJobInFlightRef.current) {
      dragJobQueuedRef.current = true
      return
    }

    dragJobInFlightRef.current = true
    dragJobQueuedRef.current = false
    const session = dragSessionRef.current
    const dimensions = getFractalDragDimensions(cfg.width, cfg.height, cfg.quality)
    const jobId = nextJobId
    nextJobId += 1

    previewJobsRef.current.set(jobId, (pixels) => {
      dragJobInFlightRef.current = false
      if (session === dragSessionRef.current) {
        try {
          dragLayerRef.current = {
            canvas: pixelsToLayerCanvas(
              pixels,
              dimensions.width,
              dimensions.height,
              dragLayerRef.current?.canvas || null,
            ),
            centerReal: dragParameters.centerReal,
            centerImag: dragParameters.centerImag,
            spanX,
            spanY,
            signature,
          }
          if (dragRef.current) {
            compositePreview(dragRef.current.currentCenterReal, dragRef.current.currentCenterImag)
          }
        } catch (error) {
          console.warn('Unable to display intermediate fractal drag frame.', error)
        }
      }

      if (dragJobQueuedRef.current && dragRef.current) {
        dragJobQueuedRef.current = false
        dispatchDragRender()
      }
    })

    worker.postMessage({
      jobId,
      width: dimensions.width,
      height: dimensions.height,
      parameters: dragParameters,
      fractalType: cfg.generator.id,
      colors: cfg.colors,
      background: cfg.background,
      spanScale: DRAG_SPAN_SCALE,
    })
  }

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined
    let cancelled = false
    let worker = null
    let fallbackFrame = 0
    let context

    const layerSignature = canPan
      ? createLayerSignature({
        fractalType: generator.id,
        width,
        height,
        parameters,
        colors,
        background,
      })
      : ''

    function commitCompletedBuffer(sourceCanvas) {
      if (canPan) {
        const { spanX, spanY } = getFractalSpans({
          width,
          height,
          zoom: parameters.zoom,
          fractalType: generator.id,
        })
        const cachedCanvas = lastFullLayerRef.current?.canvas || document.createElement('canvas')
        cachedCanvas.width = sourceCanvas.width
        cachedCanvas.height = sourceCanvas.height
        cachedCanvas.getContext('2d')?.drawImage(sourceCanvas, 0, 0)
        lastFullLayerRef.current = {
          canvas: cachedCanvas,
          centerReal: parameters.centerReal,
          centerImag: parameters.centerImag,
          spanX,
          spanY,
          signature: layerSignature,
        }
        if (dragRef.current) {
          compositePreview(dragRef.current.currentCenterReal, dragRef.current.currentCenterImag)
        } else {
          dragLayerRef.current = null
          context.fillStyle = background || '#111318'
          context.fillRect(0, 0, width, height)
          context.drawImage(sourceCanvas, 0, 0, width, height)
          scheduleOverscanCache(
            layerSignature,
            parameters,
            generator.id,
            width,
            height,
            colors,
            background,
            quality,
          )
        }
      } else {
        context.fillStyle = background || '#111318'
        context.fillRect(0, 0, width, height)
        context.drawImage(sourceCanvas, 0, 0, width, height)
      }

      onError('')
      onStatusChange('Ready')
    }

    function finishWithPixels(pixels, renderWidth, renderHeight) {
      if (cancelled) return
      try {
        const buffer = pixelsToLayerCanvas(pixels, renderWidth, renderHeight)
        commitCompletedBuffer(buffer)
      } catch (error) {
        console.error('Unable to display the fractal image.', error)
        onError('Fractal rendering failed')
        onStatusChange('Error')
      }
    }

    function renderFallback({ renderRows, renderWidth, renderHeight, bufferContext }) {
      let row = 0
      const image = bufferContext.createImageData(renderWidth, renderHeight)
      function renderNextRows() {
        if (cancelled) return
        try {
          const start = row
          row = Math.min(renderHeight, row + FALLBACK_ROWS_PER_FRAME)
          renderRows(image.data, start, row)
          bufferContext.putImageData(image, 0, 0, 0, start, renderWidth, row - start)
          if (row < renderHeight) {
            fallbackFrame = window.requestAnimationFrame(renderNextRows)
          } else {
            commitCompletedBuffer(bufferContext.canvas)
          }
        } catch (error) {
          cancelled = true
          console.error('Unable to render fractal rows.', error)
          onError('Fractal rendering failed')
          onStatusChange('Error')
        }
      }
      renderNextRows()
    }

    try {
      const pixelRatio = getCanvasPixelRatio(viewport.pixelRatio, quality)
      const backingWidth = Math.round(width * pixelRatio)
      const backingHeight = Math.round(height * pixelRatio)
      context = canvas.width === backingWidth && canvas.height === backingHeight
        ? canvas.getContext('2d', { alpha: false })
        : initializeCanvas(canvas, { width, height, pixelRatio })
      if (!context) throw new Error('Unable to create the fractal canvas context.')
      context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0)
      onError('')

      if (typeof generator.render === 'function') {
        lastFullLayerRef.current = null
        overscanLayerRef.current = null
        dragLayerRef.current = null
        onStatusChange('Rendering')
        renderCanvas(context, {
          width,
          height,
          background,
          pattern: {
            generator,
            parameters,
            colors,
            seed,
          },
        })
        onStatusChange('Ready')
        return undefined
      }

      if (canPan) {
        // Keep the existing/panned preview visible until the high-quality render finishes.
        compositePreview(parameters.centerReal, parameters.centerImag)
      }

      onStatusChange('Rendering')
      const dimensions = getFractalRenderDimensions(width, height, quality)
      const buffer = document.createElement('canvas')
      buffer.width = dimensions.width
      buffer.height = dimensions.height
      const bufferContext = buffer.getContext('2d')
      if (!bufferContext) throw new Error('Unable to create the fractal pixel buffer.')

      const workerUrl = new URL('../../generators/fractals/fractalWorker.js', import.meta.url)
      try {
        worker = new Worker(workerUrl, { type: 'module' })
        const jobId = nextJobId
        nextJobId += 1
        worker.onmessage = (event) => {
          if (cancelled || event.data.jobId !== jobId) return
          finishWithPixels(event.data.pixels, dimensions.width, dimensions.height)
        }
        worker.onerror = (event) => {
          event.preventDefault()
          console.warn('Fractal worker failed; continuing with chunked main-thread rendering.', event.message)
          worker?.terminate()
          worker = null
          const renderRows = createEscapeTimeRenderer({
            width: dimensions.width,
            height: dimensions.height,
            parameters,
            fractalType: generator.id,
            colors,
            background,
          })
          renderFallback({
            renderRows,
            renderWidth: dimensions.width,
            renderHeight: dimensions.height,
            bufferContext,
          })
        }
        worker.postMessage({
          jobId,
          width: dimensions.width,
          height: dimensions.height,
          parameters,
          fractalType: generator.id,
          colors,
          background,
        })
      } catch (error) {
        worker?.terminate()
        worker = null
        console.warn('Fractal worker unavailable; using chunked main-thread rendering.', error)
        const renderRows = createEscapeTimeRenderer({
          width: dimensions.width,
          height: dimensions.height,
          parameters,
          fractalType: generator.id,
          colors,
          background,
        })
        renderFallback({
          renderRows,
          renderWidth: dimensions.width,
          renderHeight: dimensions.height,
          bufferContext,
        })
      }
    } catch (error) {
      console.error('Unable to render the fractal canvas.', error)
      onError('Fractal rendering failed')
      onStatusChange('Error')
    }

    return () => {
      cancelled = true
      worker?.terminate()
      window.cancelAnimationFrame(fallbackFrame)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- helper callbacks read latest refs/props
  }, [
    background,
    canPan,
    colors,
    generator,
    height,
    onError,
    onStatusChange,
    parameters,
    quality,
    seed,
    viewport.pixelRatio,
    width,
  ])

  function handlePointerDown(event) {
    if (!canPan || event.button > 0) return
    const canvas = event.currentTarget
    const rect = canvas.getBoundingClientRect()
    const signature = createLayerSignature({
      fractalType: generator.id,
      width,
      height,
      parameters,
      colors,
      background,
    })

    if (!lastFullLayerRef.current || lastFullLayerRef.current.signature !== signature) {
      const { spanX, spanY } = getFractalSpans({
        width,
        height,
        zoom: parameters.zoom,
        fractalType: generator.id,
      })
      const snapshot = document.createElement('canvas')
      snapshot.width = canvas.width
      snapshot.height = canvas.height
      snapshot.getContext('2d')?.drawImage(canvas, 0, 0)
      lastFullLayerRef.current = {
        canvas: snapshot,
        centerReal: parameters.centerReal,
        centerImag: parameters.centerImag,
        spanX,
        spanY,
        signature,
      }
    }

    dragSessionRef.current += 1
    dragJobQueuedRef.current = false
    dragRef.current = {
      clientX: event.clientX,
      clientY: event.clientY,
      startCenterReal: parameters.centerReal,
      startCenterImag: parameters.centerImag,
      currentCenterReal: parameters.centerReal,
      currentCenterImag: parameters.centerImag,
      rect,
    }
    canvas.setPointerCapture(event.pointerId)
    canvas.style.cursor = 'grabbing'

    // Prime an overscan backdrop if none exists yet for this signature.
    if (!overscanLayerRef.current || overscanLayerRef.current.signature !== signature) {
      scheduleOverscanCache(
        signature,
        parameters,
        generator.id,
        width,
        height,
        colors,
        background,
        quality,
      )
    }
  }

  function handlePointerMove(event) {
    const drag = dragRef.current
    if (!canPan || !drag) return

    const deltaX = event.clientX - drag.clientX
    const deltaY = event.clientY - drag.clientY
    const delta = getFractalPanDelta({
      deltaX,
      deltaY,
      rectWidth: drag.rect.width,
      rectHeight: drag.rect.height,
      width,
      height,
      zoom: parameters.zoom,
      fractalType: generator.id,
    })
    const nextCenter = clampFractalCenter(
      generator.id,
      drag.startCenterReal + delta.real,
      drag.startCenterImag + delta.imaginary,
    )
    drag.currentCenterReal = nextCenter.centerReal
    drag.currentCenterImag = nextCenter.centerImag

    scheduleComposite(nextCenter.centerReal, nextCenter.centerImag)
    dispatchDragRender()
  }

  function handlePointerUp(event) {
    const drag = dragRef.current
    dragRef.current = null
    dragSessionRef.current += 1
    dragJobQueuedRef.current = false
    window.cancelAnimationFrame(previewFrameRef.current)
    previewFrameRef.current = 0
    event.currentTarget.style.cursor = canPan ? 'grab' : 'default'
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (!drag) return

    compositePreview(drag.currentCenterReal, drag.currentCenterImag)
    const deltaReal = drag.currentCenterReal - drag.startCenterReal
    const deltaImag = drag.currentCenterImag - drag.startCenterImag
    if (deltaReal !== 0 || deltaImag !== 0) {
      onPanRef.current(deltaReal, deltaImag)
    }
  }

  function handleKeyDown(event) {
    if (!canPan) return
    const { spanX, spanY } = getFractalSpans({
      width,
      height,
      zoom: parameters.zoom,
      fractalType: generator.id,
    })
    const distance = 0.05
    const offsets = {
      ArrowLeft: [spanX * distance, 0],
      ArrowRight: [-spanX * distance, 0],
      ArrowUp: [0, spanY * distance],
      ArrowDown: [0, -spanY * distance],
    }
    const offset = offsets[event.key]
    if (!offset) return
    event.preventDefault()
    onPan(...offset)
  }

  const fitScale = viewport.width > 0 && viewport.height > 0
    ? Math.min(viewport.width / width, viewport.height / height)
    : 0
  const displayWidth = Math.max(0, Math.round(width * fitScale * zoom))
  const displayHeight = Math.max(0, Math.round(height * fitScale * zoom))

  return (
    <div className="artboard" data-tour="artboard">
      <div className="artboard__meta">
        <div className="artboard__label">
          <span className="artboard__label-mark" />
          <span>FRACTAL CANVAS</span>
          <span className="artboard__meta-separator">/</span>
          <span>{width} × {height}</span>
        </div>
        <span className="artboard__mode">{generator.name.toUpperCase()}</span>
      </div>
      <div className="artboard__viewport">
        <div className="artboard__fit-area" ref={measureRef}>
          <div
            className="artboard__frame"
            style={{ width: displayWidth, height: displayHeight }}
          >
            <canvas
              ref={canvasRef}
              className={`art-canvas fractal-canvas${canPan ? ' is-pannable' : ''}`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onKeyDown={handleKeyDown}
              tabIndex={canPan ? 0 : -1}
              aria-label={`${generator.name} mathematical canvas, ${width} by ${height} pixels`}
              aria-describedby={canPan ? 'fractal-canvas-navigation-help' : undefined}
            />
          </div>
        </div>
      </div>
      <div className="artboard__footer">
        <span id={canPan ? 'fractal-canvas-navigation-help' : undefined}>
          {canPan ? 'Drag or focus the canvas and use arrow keys to pan the complex plane' : 'Recursive mathematical construction'}
        </span>
        <span>{Math.round(zoom * 100)}% zoom</span>
      </div>
    </div>
  )
}

export default FractalCanvas

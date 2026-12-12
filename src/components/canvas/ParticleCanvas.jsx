import { useEffect, useLayoutEffect, useRef } from 'react'
import { initializeCanvas } from '../../engine/canvas.js'
import { useCanvasViewport } from '../../hooks/useCanvasViewport.js'
import {
  addInteractiveForce,
  clearParticleTrails,
  createParticleSystem,
  drawParticleSystem,
  stepParticleSystem,
} from '../../generators/particles/ParticleSystem.js'
import {
  getCanvasPixelRatio,
  getEffectiveParticleParameters,
} from '../../utils/renderQuality.js'

const FRAME_INTERVAL = 1000 / 30

function ParticleCanvas({
  width,
  height,
  background,
  zoom,
  generator,
  parameters,
  colors,
  seed,
  quality,
  paused,
  reducedMotion,
  restartKey,
  clearTrailsKey,
  resetKey,
  interactionMode,
  onStatusChange,
  onError,
}) {
  const canvasRef = useRef(null)
  const { measureRef, viewport } = useCanvasViewport()
  const systemRef = useRef(null)
  const contextRef = useRef(null)
  const pointerRef = useRef(null)
  const pointerDownRef = useRef(false)
  const configRef = useRef(null)
  const simulationIdRef = useRef(0)
  const animationFrameRef = useRef(0)

  useLayoutEffect(() => {
    configRef.current = {
      background,
      colors,
      interactionMode,
      parameters,
      reducedMotion,
      quality,
      width,
      height,
    }
  }, [background, colors, interactionMode, parameters, quality, reducedMotion, width, height])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    try {
      const simulationId = simulationIdRef.current + 1
      simulationIdRef.current = simulationId
      const current = configRef.current
      const context = initializeCanvas(canvas, {
        width,
        height,
        pixelRatio: getCanvasPixelRatio(viewport.pixelRatio, quality),
      })
      const effectiveParameters = getEffectiveParticleParameters(current.parameters, current.quality)
      const system = createParticleSystem({
        mode: generator.mode,
        width,
        height,
        parameters: effectiveParameters,
        seed,
      })
      contextRef.current = context
      systemRef.current = system
      pointerRef.current = null
      context.fillStyle = current.background
      context.fillRect(0, 0, width, height)
      drawParticleSystem(context, system, current.parameters, current.colors, current.background)
      onError('')
    } catch (error) {
      console.error('Unable to initialize the particle simulation.', error)
      onError('Particle simulation failed')
      onStatusChange('Error')
    }

    return () => {
      simulationIdRef.current += 1
      systemRef.current = null
      contextRef.current = null
      pointerRef.current = null
    }
  }, [
    generator.mode,
    height,
    onError,
    onStatusChange,
    quality,
    resetKey,
    restartKey,
    seed,
    viewport.pixelRatio,
    width,
  ])

  useEffect(() => {
    const context = contextRef.current
    const system = systemRef.current
    if (!context || !system) return
    const current = configRef.current
    clearParticleTrails(system)
    context.fillStyle = current.background
    context.fillRect(0, 0, current.width, current.height)
    drawParticleSystem(
      context,
      system,
      current.parameters,
      current.colors,
      current.background,
    )
  }, [clearTrailsKey])

  useEffect(() => {
    const context = contextRef.current
    const system = systemRef.current
    if (!context || !system) return
    if (paused || background !== system.renderedBackground) {
      context.fillStyle = background
      context.fillRect(0, 0, width, height)
    }
    drawParticleSystem(context, system, parameters, colors, background)
    system.renderedBackground = background
  }, [background, colors, parameters, paused, width, height])

  useEffect(() => {
    if (!contextRef.current || !systemRef.current) return undefined
    if (paused) {
      onStatusChange('Paused')
      return undefined
    }

    onStatusChange('Running')
    const simulationId = simulationIdRef.current
    let lastFrameTime = 0

    function animate(timestamp) {
      if (simulationIdRef.current !== simulationId) return
      animationFrameRef.current = window.requestAnimationFrame(animate)
      const current = configRef.current
      const interval = current.reducedMotion ? 1000 / 12 : FRAME_INTERVAL
      if (timestamp - lastFrameTime < interval) return

      const delta = 1
      lastFrameTime = timestamp

      stepParticleSystem(
        systemRef.current,
        current.parameters,
        delta,
        pointerRef.current,
        current.interactionMode,
      )
      drawParticleSystem(
        contextRef.current,
        systemRef.current,
        current.parameters,
        current.colors,
        current.background,
      )
    }

    animationFrameRef.current = window.requestAnimationFrame(animate)
    return () => {
      window.cancelAnimationFrame(animationFrameRef.current)
      animationFrameRef.current = 0
    }
  }, [
    generator.mode,
    height,
    onStatusChange,
    paused,
    quality,
    reducedMotion,
    resetKey,
    restartKey,
    seed,
    viewport.pixelRatio,
    width,
  ])

  function eventPosition(event) {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / rect.width * width,
      y: (event.clientY - rect.top) / rect.height * height,
    }
  }

  function handlePointerDown(event) {
    const point = eventPosition(event)
    pointerRef.current = point
    pointerDownRef.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
    if (generator.mode === 'attraction' && interactionMode !== 'none') {
      addInteractiveForce(systemRef.current, point.x, point.y, interactionMode)
      if (paused && contextRef.current && systemRef.current) {
        drawParticleSystem(
          contextRef.current,
          systemRef.current,
          parameters,
          colors,
          background,
        )
      }
    }
  }

  function handlePointerMove(event) {
    pointerRef.current = eventPosition(event)
  }

  function handlePointerUp(event) {
    pointerDownRef.current = false
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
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
          <span>PARTICLE SIMULATION</span>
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
              className="art-canvas particle-canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onPointerLeave={() => {
                if (!pointerDownRef.current) pointerRef.current = null
              }}
              aria-label={`${generator.name} animated particle canvas, ${width} by ${height} pixels`}
            />
          </div>
        </div>
      </div>
      <div className="artboard__footer">
        <span>{paused ? 'Simulation paused' : 'Simulation running'} · Click or move to interact</span>
        <span>{Math.round(zoom * 100)}% zoom</span>
      </div>
    </div>
  )
}

export default ParticleCanvas

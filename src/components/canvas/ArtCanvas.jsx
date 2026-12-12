import { useEffect, useRef } from 'react'
import { initializeCanvas } from '../../engine/canvas.js'
import { renderCanvas } from '../../engine/renderer.js'
import { useCanvasViewport } from '../../hooks/useCanvasViewport.js'
import { getCanvasPixelRatio } from '../../utils/renderQuality.js'
import Icon from '../ui/Icon.jsx'

function ArtCanvas({
  width,
  height,
  background,
  zoom,
  pattern,
  patternEnabled,
  quality,
  onStatusChange,
  onError,
}) {
  const canvasRef = useRef(null)
  const { measureRef, viewport } = useCanvasViewport()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return undefined

    onStatusChange('Rendering')
    const frameId = window.requestAnimationFrame(() => {
      try {
        const context = initializeCanvas(canvas, {
          width,
          height,
          pixelRatio: getCanvasPixelRatio(viewport.pixelRatio, quality),
        })
        renderCanvas(context, {
          width,
          height,
          background,
          pattern: patternEnabled
            ? {
              ...pattern,
              rendering: { pixelRatio: viewport.pixelRatio },
            }
            : null,
        })
        onError('')
        onStatusChange('Ready')
      } catch (error) {
        console.error('Unable to render the artwork canvas.', error)
        onError('Canvas rendering failed')
        onStatusChange('Error')
      }
    })

    return () => window.cancelAnimationFrame(frameId)
  }, [background, height, onError, onStatusChange, pattern, patternEnabled, quality, viewport.pixelRatio, width])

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
          <span>ARTBOARD</span>
          <span className="artboard__meta-separator">/</span>
          <span>{width} × {height}</span>
        </div>
        <span className="artboard__mode">RGB · 8 BIT</span>
      </div>
      <div className="artboard__viewport">
        <div className="artboard__fit-area" ref={measureRef}>
          <div
            className="artboard__frame"
            style={{ width: displayWidth, height: displayHeight }}
          >
            <canvas
              ref={canvasRef}
              className="art-canvas"
              aria-label={patternEnabled
                ? `${pattern.generator.name} artwork canvas, ${width} by ${height} pixels`
                : `Blank artwork canvas, ${width} by ${height} pixels`}
            />
            {!patternEnabled && (
              <div className="canvas-empty-state" aria-hidden="true">
                <span className="canvas-empty-state__icon">
                  <Icon name="sparkle" size={19} />
                </span>
                <span className="canvas-empty-state__title">Canvas cleared</span>
                <span className="canvas-empty-state__copy">Change a parameter to regenerate</span>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="artboard__footer">
        <span>Canvas · {width} × {height} px</span>
        <span>{Math.round(zoom * 100)}% zoom</span>
      </div>
    </div>
  )
}

export default ArtCanvas

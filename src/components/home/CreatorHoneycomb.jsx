import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  CREATOR_HONEYCOMB_CONFIG,
  createHexGrid,
  drawHexagon,
  drawLitHexCell,
  drawStaticHexGrid,
  getHoneycombPalette,
} from '../../utils/hexGrid.js'

const SWEEP_DURATION = 1600

function CreatorHoneycomb({ reducedMotion = false, theme = 'dark', onComplete }) {
  const canvasRef = useRef(null)
  const paletteRef = useRef(getHoneycombPalette(theme))
  const onCompleteRef = useRef(onComplete)
  const gridRef = useRef(null)
  const hasCompletedRef = useRef(false)
  const drawStaticRef = useRef(null)

  useLayoutEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  useEffect(() => {
    paletteRef.current = getHoneycombPalette(theme)
    if (hasCompletedRef.current || reducedMotion) {
      drawStaticRef.current?.()
    }
  }, [reducedMotion, theme])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.closest('.creator-composition')
    if (!canvas || !parent) return undefined

    const context = canvas.getContext('2d', {
      alpha: true,
      willReadFrequently: false,
    })
    if (!context) {
      hasCompletedRef.current = true
      onCompleteRef.current?.()
      return undefined
    }

    const innerRadius = CREATOR_HONEYCOMB_CONFIG.hexRadius - 1.2
    let width = 0
    let height = 0
    let animationFrame = 0
    let completeCalled = hasCompletedRef.current

    function complete() {
      if (completeCalled) return
      completeCalled = true
      hasCompletedRef.current = true
      onCompleteRef.current?.()
    }

    function drawStaticGrid() {
      drawStaticHexGrid(context, gridRef.current, innerRadius, paletteRef.current, {
        fillBackground: false,
      })
    }

    drawStaticRef.current = drawStaticGrid

    function resize() {
      const rect = parent.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const grid = createHexGrid(width, height, CREATOR_HONEYCOMB_CONFIG.hexRadius)
      for (const cell of grid.cells) {
        cell.energy = 0
        cell.phase = (cell.x / Math.max(width, 1)) * 90
          + (cell.y / Math.max(height, 1)) * 60
      }
      gridRef.current = grid
      drawStaticGrid()
    }

    function animate(startTime) {
      function render(timestamp) {
        const grid = gridRef.current
        const palette = paletteRef.current
        if (!grid) {
          drawStaticGrid()
          complete()
          animationFrame = 0
          return
        }

        const elapsed = timestamp - startTime
        const progress = Math.min(1, elapsed / SWEEP_DURATION)
        const sweepX = -CREATOR_HONEYCOMB_CONFIG.excitationRadius
          + progress * (
            width
            + CREATOR_HONEYCOMB_CONFIG.excitationRadius * 2
          )
        const influenceSquared = CREATOR_HONEYCOMB_CONFIG.excitationRadius
          * CREATOR_HONEYCOMB_CONFIG.excitationRadius
        const timeShift = (timestamp * 0.025) % 360

        context.clearRect(0, 0, width, height)
        context.lineWidth = 1
        context.strokeStyle = palette.baseStroke

        let hasActiveEnergy = false
        for (const cell of grid.cells) {
          if (progress < 1) {
            const dx = cell.x - sweepX
            const distanceSquared = dx * dx
            if (distanceSquared < influenceSquared) {
              const distance = Math.sqrt(distanceSquared)
              const normalized = 1 - distance / CREATOR_HONEYCOMB_CONFIG.excitationRadius
              const targetEnergy = normalized ** 1.5
              if (targetEnergy > cell.energy) {
                cell.energy += (targetEnergy - cell.energy) * 0.45
              }
            }
          }

          cell.energy *= CREATOR_HONEYCOMB_CONFIG.trailPersistence
          if (cell.energy < 0.008) cell.energy = 0
          else hasActiveEnergy = true

          if (cell.energy === 0) {
            drawHexagon(context, {
              ...cell,
              size: innerRadius,
            })
            context.stroke()
          } else {
            drawLitHexCell(context, cell, innerRadius, cell.energy, timeShift, palette, {
              drawInnerRing: false,
            })
          }
        }

        if (progress >= 1 && !completeCalled) {
          complete()
        }

        if (progress < 1 || hasActiveEnergy) {
          animationFrame = window.requestAnimationFrame(render)
          return
        }

        drawStaticGrid()
        animationFrame = 0
      }

      animationFrame = window.requestAnimationFrame(render)
    }

    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(resize)
    observer?.observe(parent)
    window.addEventListener('resize', resize)
    resize()

    if (reducedMotion || hasCompletedRef.current) {
      drawStaticGrid()
      complete()
    } else {
      animationFrame = window.requestAnimationFrame((timestamp) => animate(timestamp))
    }

    return () => {
      drawStaticRef.current = null
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      window.cancelAnimationFrame(animationFrame)
    }
  }, [reducedMotion])

  return (
    <canvas ref={canvasRef} className="creator-honeycomb" aria-hidden="true" />
  )
}

export default CreatorHoneycomb

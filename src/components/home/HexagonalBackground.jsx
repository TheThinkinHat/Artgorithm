import { useEffect, useRef } from 'react'
import {
  LANDING_HONEYCOMB_CONFIG,
  createHexGrid,
  drawHexagon,
  drawLitHexCell,
  drawStaticHexGrid,
  getHoneycombPalette,
} from '../../utils/hexGrid.js'

const MAX_PIXEL_RATIO = 2
const {
  hexRadius: HEX_RADIUS,
  excitationRadius: EXCITATION_RADIUS,
  trailPersistence: TRAIL_PERSISTENCE,
} = LANDING_HONEYCOMB_CONFIG

function isNonInteractiveTarget(target) {
  return target instanceof Element && Boolean(target.closest('#home-about'))
}

function HexagonalBackground({ reducedMotion = false, interactive = true, theme = 'dark' }) {
  const canvasRef = useRef(null)
  const themeRef = useRef(theme)
  const paletteRef = useRef(getHoneycombPalette(theme))
  const gridRef = useRef(null)
  const drawStaticRef = useRef(null)

  useEffect(() => {
    themeRef.current = theme
    paletteRef.current = getHoneycombPalette(theme)
    drawStaticRef.current?.()
  }, [theme])

  useEffect(() => {
    const canvas = canvasRef.current
    const parent = canvas?.closest('.home-workspace')
    if (!canvas || !parent) return undefined

    const context = canvas.getContext('2d', {
      alpha: true,
      willReadFrequently: false,
    })
    if (!context) return undefined

    const staticFallback = !interactive
      || Number(navigator.hardwareConcurrency) <= 2
      || Number(navigator.deviceMemory) <= 2
    const frameInterval = reducedMotion ? 1000 / 12 : 0
    const innerRadius = HEX_RADIUS - 1.2
    let ripples = []
    let pointer = {
      x: -9999,
      y: -9999,
      active: false,
    }
    let animationFrame = 0
    let lastRenderTimestamp = 0
    let width = 0
    let height = 0

    function drawStaticGrid() {
      drawStaticHexGrid(context, gridRef.current, innerRadius, paletteRef.current, {
        fillBackground: true,
      })
    }

    drawStaticRef.current = drawStaticGrid

    function resize() {
      const rect = parent.getBoundingClientRect()
      width = Math.max(1, Math.round(rect.width))
      height = Math.max(1, Math.round(rect.height))
      const pixelRatio = Math.min(
        window.devicePixelRatio || 1,
        MAX_PIXEL_RATIO,
      )
      canvas.width = Math.round(width * pixelRatio)
      canvas.height = Math.round(height * pixelRatio)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
      const grid = createHexGrid(width, height, HEX_RADIUS)
      for (const cell of grid.cells) {
        cell.energy = 0
        cell.phase = (cell.x / Math.max(width, 1)) * 90
          + (cell.y / Math.max(height, 1)) * 60
      }
      gridRef.current = grid
      drawStaticGrid()
    }

    function render(timestamp) {
      if (
        frameInterval > 0
        && timestamp - lastRenderTimestamp < frameInterval
      ) {
        animationFrame = window.requestAnimationFrame(render)
        return
      }
      lastRenderTimestamp = timestamp

      const grid = gridRef.current
      const palette = paletteRef.current
      if (!grid) {
        animationFrame = window.requestAnimationFrame(render)
        return
      }

      context.fillStyle = palette.background
      context.fillRect(0, 0, width, height)

      const timeShift = (timestamp * 0.025) % 360
      const influenceSquared = EXCITATION_RADIUS * EXCITATION_RADIUS

      for (let index = ripples.length - 1; index >= 0; index -= 1) {
        const ripple = ripples[index]
        ripple.radius += 7.5
        ripple.strength *= 0.96
        if (
          ripple.strength < 0.02
          || ripple.radius > Math.max(width, height) * 1.2
        ) {
          ripples.splice(index, 1)
        }
      }

      context.lineWidth = 1
      context.strokeStyle = palette.baseStroke

      for (const cell of grid.cells) {
        if (pointer.active) {
          const dx = cell.x - pointer.x
          const dy = cell.y - pointer.y
          const distanceSquared = dx * dx + dy * dy

          if (distanceSquared < influenceSquared) {
            const distance = Math.sqrt(distanceSquared)
            const normalized = 1 - distance / EXCITATION_RADIUS
            const targetEnergy = normalized ** 1.5
            if (targetEnergy > cell.energy) {
              cell.energy += (targetEnergy - cell.energy) * 0.45
            }
          }
        }

        for (const ripple of ripples) {
          const distance = Math.hypot(cell.x - ripple.x, cell.y - ripple.y)
          const band = Math.abs(distance - ripple.radius)
          if (band < 45) {
            const waveEnergy = (1 - band / 45) * ripple.strength
            if (waveEnergy > cell.energy) {
              cell.energy = Math.min(1, waveEnergy)
            }
          }
        }

        cell.energy *= TRAIL_PERSISTENCE
        if (cell.energy < 0.008) {
          cell.energy = 0
        }

        if (cell.energy === 0) {
          drawHexagon(context, {
            ...cell,
            size: innerRadius,
          })
          context.stroke()
        }
      }

      for (const cell of grid.cells) {
        if (cell.energy <= 0) continue
        drawLitHexCell(context, cell, innerRadius, cell.energy, timeShift, palette, {
          drawInnerRing: true,
        })
      }

      animationFrame = window.requestAnimationFrame(render)
    }

    function updatePointer(clientX, clientY) {
      const rect = canvas.getBoundingClientRect()
      pointer = {
        x: (clientX - rect.left) * width / rect.width,
        y: (clientY - rect.top) * height / rect.height,
        active: true,
      }
    }

    function handlePointerMove(event) {
      if (staticFallback || event.pointerType === 'touch') return
      if (isNonInteractiveTarget(event.target)) {
        pointer.active = false
        return
      }
      updatePointer(event.clientX, event.clientY)
    }

    function handlePointerLeave() {
      pointer.active = false
    }

    function handlePointerDown(event) {
      if (staticFallback || event.pointerType === 'touch') return
      if (event.target instanceof Element && event.target.closest('button, a, input, aside, #home-about')) return
      updatePointer(event.clientX, event.clientY)
      ripples.push({
        x: pointer.x,
        y: pointer.y,
        radius: 10,
        strength: 0.95,
      })
    }

    function handleTouchStart(event) {
      if (staticFallback || event.touches.length === 0) return
      if (isNonInteractiveTarget(event.target)) {
        pointer.active = false
        return
      }
      const touch = event.touches[0]
      updatePointer(touch.clientX, touch.clientY)
      ripples.push({
        x: pointer.x,
        y: pointer.y,
        radius: 10,
        strength: 0.9,
      })
    }

    function handleTouchMove(event) {
      if (staticFallback || event.touches.length === 0) return
      if (isNonInteractiveTarget(event.target)) {
        pointer.active = false
        return
      }
      const touch = event.touches[0]
      updatePointer(touch.clientX, touch.clientY)
    }

    function handleTouchEnd() {
      pointer.active = false
    }

    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(resize)
    observer?.observe(parent)
    window.addEventListener('resize', resize)
    if (!staticFallback) {
      window.addEventListener('pointermove', handlePointerMove)
      window.addEventListener('pointerleave', handlePointerLeave)
      window.addEventListener('pointerdown', handlePointerDown)
      window.addEventListener('touchstart', handleTouchStart, { passive: true })
      window.addEventListener('touchmove', handleTouchMove, { passive: true })
      window.addEventListener('touchend', handleTouchEnd)
    }
    resize()
    if (!staticFallback) {
      animationFrame = window.requestAnimationFrame(render)
    }

    return () => {
      drawStaticRef.current = null
      observer?.disconnect()
      window.removeEventListener('resize', resize)
      if (!staticFallback) {
        window.removeEventListener('pointermove', handlePointerMove)
        window.removeEventListener('pointerleave', handlePointerLeave)
        window.removeEventListener('pointerdown', handlePointerDown)
        window.removeEventListener('touchstart', handleTouchStart)
        window.removeEventListener('touchmove', handleTouchMove)
        window.removeEventListener('touchend', handleTouchEnd)
      }
      window.cancelAnimationFrame(animationFrame)
    }
  }, [interactive, reducedMotion])

  return (
    <div className="hex-background" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  )
}

export default HexagonalBackground

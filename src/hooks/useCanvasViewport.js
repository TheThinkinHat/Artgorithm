import { useEffect, useRef, useState } from 'react'

export function useCanvasViewport() {
  const measureRef = useRef(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0, pixelRatio: 1 })

  useEffect(() => {
    const element = measureRef.current
    if (!element) return undefined

    let resizeFrame = 0

    function measure() {
      setViewport((current) => {
        const next = {
          width: element.clientWidth,
          height: element.clientHeight,
          pixelRatio: window.devicePixelRatio || 1,
        }
        return current.width === next.width
          && current.height === next.height
          && current.pixelRatio === next.pixelRatio
          ? current
          : next
      })
    }

    function scheduleMeasure() {
      if (resizeFrame) return
      resizeFrame = window.requestAnimationFrame(() => {
        resizeFrame = 0
        measure()
      })
    }

    const observer = typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(measure)
    observer?.observe(element)
    window.addEventListener('resize', scheduleMeasure)
    measure()

    return () => {
      observer?.disconnect()
      window.removeEventListener('resize', scheduleMeasure)
      window.cancelAnimationFrame(resizeFrame)
    }
  }, [])

  return { measureRef, viewport }
}

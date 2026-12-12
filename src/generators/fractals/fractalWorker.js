import { createEscapeTimeRenderer } from './fractalPixels.js'

self.onmessage = (event) => {
  const {
    jobId,
    width,
    height,
    parameters,
    fractalType,
    colors,
    background,
    spanScale = 1,
  } = event.data
  const pixels = new Uint8ClampedArray(width * height * 4)
  const renderRows = createEscapeTimeRenderer({
    width,
    height,
    parameters,
    fractalType,
    colors,
    background,
    spanScale,
  })
  renderRows(pixels, 0, height)
  self.postMessage({ jobId, pixels }, [pixels.buffer])
}

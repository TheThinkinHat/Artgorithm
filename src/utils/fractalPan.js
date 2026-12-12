export const FRACTAL_CENTER_BOUNDS = {
  mandelbrot: { minReal: -2.5, maxReal: 1.5, minImag: -1.5, maxImag: 1.5 },
  julia: { minReal: -2, maxReal: 2, minImag: -2, maxImag: 2 },
}

const DRAG_PIXEL_BUDGETS = {
  performance: 36_000,
  balanced: 72_000,
  high: 110_000,
}

const OVERSCAN_PIXEL_BUDGETS = {
  performance: 42_000,
  balanced: 68_000,
  high: 96_000,
}

export function getFractalSpans({ width, height, zoom, fractalType, spanScale = 1 }) {
  const safeWidth = Math.max(1, width)
  const safeHeight = Math.max(1, height)
  const safeZoom = Math.max(0.01, zoom || 1)
  const baseSpanX = (fractalType === 'mandelbrot' ? 3.6 : 4) / safeZoom
  const spanX = baseSpanX * spanScale
  const spanY = spanX * safeHeight / safeWidth
  return { spanX, spanY }
}

export function clampFractalCenter(fractalType, centerReal, centerImag) {
  const bounds = FRACTAL_CENTER_BOUNDS[fractalType]
  if (!bounds) return { centerReal, centerImag }
  return {
    centerReal: Number(Math.min(bounds.maxReal, Math.max(bounds.minReal, centerReal)).toFixed(5)),
    centerImag: Number(Math.min(bounds.maxImag, Math.max(bounds.minImag, centerImag)).toFixed(5)),
  }
}

export function getFractalPanDelta({
  deltaX,
  deltaY,
  rectWidth,
  rectHeight,
  width,
  height,
  zoom,
  fractalType,
}) {
  const safeRectWidth = Math.max(1, rectWidth)
  const safeRectHeight = Math.max(1, rectHeight)
  const { spanX, spanY } = getFractalSpans({ width, height, zoom, fractalType })

  return {
    real: -deltaX / safeRectWidth * spanX,
    imaginary: -deltaY / safeRectHeight * spanY,
  }
}

export function getScaledPixelBudgetDimensions(width, height, pixelBudget) {
  const safeWidth = Math.max(1, width)
  const safeHeight = Math.max(1, height)
  const scale = Math.min(1, Math.sqrt(pixelBudget / (safeWidth * safeHeight)))
  return {
    width: Math.max(1, Math.floor(safeWidth * scale)),
    height: Math.max(1, Math.floor(safeHeight * scale)),
  }
}

export function getFractalDragDimensions(width, height, quality = 'balanced') {
  const budget = DRAG_PIXEL_BUDGETS[quality] ?? DRAG_PIXEL_BUDGETS.balanced
  return getScaledPixelBudgetDimensions(width, height, budget)
}

export function getFractalOverscanDimensions(width, height, quality = 'balanced') {
  const budget = OVERSCAN_PIXEL_BUDGETS[quality] ?? OVERSCAN_PIXEL_BUDGETS.balanced
  return getScaledPixelBudgetDimensions(width, height, budget)
}

export function getPreviewLayerPlacement({
  layerCenterReal,
  layerCenterImag,
  layerSpanX,
  layerSpanY,
  viewCenterReal,
  viewCenterImag,
  viewSpanX,
  viewSpanY,
  width,
  height,
}) {
  const drawWidth = width * (layerSpanX / viewSpanX)
  const drawHeight = height * (layerSpanY / viewSpanY)
  const layerLeft = layerCenterReal - layerSpanX / 2
  const viewLeft = viewCenterReal - viewSpanX / 2
  const layerTop = layerCenterImag - layerSpanY / 2
  const viewTop = viewCenterImag - viewSpanY / 2

  return {
    dx: ((layerLeft - viewLeft) / viewSpanX) * width,
    dy: ((layerTop - viewTop) / viewSpanY) * height,
    dw: drawWidth,
    dh: drawHeight,
  }
}

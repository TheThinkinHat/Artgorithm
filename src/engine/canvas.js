const MAX_BACKING_STORE_PIXELS = 16_777_216

export function initializeCanvas(canvas, { width, height, pixelRatio }) {
  const context = canvas.getContext('2d', { alpha: false })
  if (!context) {
    throw new Error('The browser could not create a 2D canvas context.')
  }

  resizeCanvas(canvas, context, { width, height, pixelRatio })
  return context
}

export function resizeCanvas(canvas, context, { width, height, pixelRatio = 1 }) {
  const requestedRatio = Number.isFinite(pixelRatio) && pixelRatio > 0
    ? Math.min(pixelRatio, 2)
    : 1
  const pixelLimitRatio = Math.sqrt(MAX_BACKING_STORE_PIXELS / (width * height))
  const ratio = Math.min(requestedRatio, pixelLimitRatio)

  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  context.setTransform(ratio, 0, 0, ratio, 0, 0)
}

export function clearCanvas(context, { width, height, background }) {
  context.clearRect(0, 0, width, height)
  if (!background) return
  context.fillStyle = background
  context.fillRect(0, 0, width, height)
}

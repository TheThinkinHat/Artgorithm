import { createPaletteSampler } from '../../utils/palette.js'

const PALETTE_LOOKUP_SIZE = 2048

function colorChannels(color) {
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ]
}

export function createEscapeTimeRenderer({
  width,
  height,
  parameters,
  fractalType,
  colors,
  background,
  spanScale = 1,
}) {
  const iterations = Math.max(1, Math.min(300, Math.floor(parameters.iterations)))
  const spanX = ((fractalType === 'mandelbrot' ? 3.6 : 4) / parameters.zoom) * spanScale
  const spanY = spanX * height / width
  const centerReal = parameters.centerReal
  const centerImag = parameters.centerImag
  const realConstant = parameters.constantReal
  const imaginaryConstant = parameters.constantImag
  const palette = Array.isArray(colors.palette) && colors.palette.length > 0
    ? colors.palette
    : [colors.lineColor, colors.fillColor]
  const sampleColor = createPaletteSampler([colors.lineColor, ...palette, colors.fillColor], {
    offset: colors.offset,
    reverse: colors.reverse,
    interpolation: colors.interpolation,
  })
  const opacity = Math.max(0, Math.min(1, colors.opacity))
  const opacityVariation = Math.max(0, Math.min(1, colors.opacityVariation))
  const backgroundRgb = background ? colorChannels(background) : null
  const isSingleColor = colors.mode === 'single'
  const singleRgb = colorChannels(colors.lineColor)
  const colorLookup = isSingleColor ? null : new Uint8Array(PALETTE_LOOKUP_SIZE * 3)
  if (colorLookup) {
    for (let index = 0; index < PALETTE_LOOKUP_SIZE; index += 1) {
      const rgb = colorChannels(sampleColor(index / (PALETTE_LOOKUP_SIZE - 1)))
      const lookupIndex = index * 3
      colorLookup[lookupIndex] = rgb[0]
      colorLookup[lookupIndex + 1] = rgb[1]
      colorLookup[lookupIndex + 2] = rgb[2]
    }
  }

  return function renderRows(data, startRow, endRow) {
    for (let y = startRow; y < endRow; y += 1) {
      const imaginary = centerImag + (y / height - 0.5) * spanY
      for (let x = 0; x < width; x += 1) {
        const real = centerReal + (x / width - 0.5) * spanX
        let zr = fractalType === 'mandelbrot' ? 0 : real
        let zi = fractalType === 'mandelbrot' ? 0 : imaginary
        const cr = fractalType === 'mandelbrot' ? real : realConstant
        const ci = fractalType === 'mandelbrot' ? imaginary : imaginaryConstant
        let iteration = 0
        let magnitudeSquared = 0

        while (iteration < iterations && magnitudeSquared <= 4) {
          const nextReal = zr * zr - zi * zi + cr
          zi = 2 * zr * zi + ci
          zr = nextReal
          magnitudeSquared = zr * zr + zi * zi
          iteration += 1
        }

        const pixelIndex = (y * width + x) * 4
        if (iteration === iterations) {
          if (backgroundRgb) {
            data[pixelIndex] = backgroundRgb[0]
            data[pixelIndex + 1] = backgroundRgb[1]
            data[pixelIndex + 2] = backgroundRgb[2]
            data[pixelIndex + 3] = 255
          } else {
            data[pixelIndex + 3] = 0
          }
          continue
        }

        const smoothIteration = Math.max(
          0,
          iteration + 1 - Math.log2(Math.max(1e-8, Math.log2(Math.sqrt(magnitudeSquared)))),
        )
        const progress = Math.min(1, smoothIteration / iterations)
        const alphaWave = 1 - opacityVariation * (0.25 + 0.75 * Math.abs(Math.sin(progress * Math.PI * 2)))
        const alpha = opacity * alphaWave

        if (isSingleColor) {
          data[pixelIndex] = singleRgb[0]
          data[pixelIndex + 1] = singleRgb[1]
          data[pixelIndex + 2] = singleRgb[2]
        } else {
          const lookupIndex = Math.floor(progress * (PALETTE_LOOKUP_SIZE - 1)) * 3
          data[pixelIndex] = colorLookup[lookupIndex]
          data[pixelIndex + 1] = colorLookup[lookupIndex + 1]
          data[pixelIndex + 2] = colorLookup[lookupIndex + 2]
        }
        data[pixelIndex + 3] = Math.round(alpha * 255)
      }
    }
  }
}

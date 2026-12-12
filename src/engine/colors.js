import { createPaletteSampler } from '../utils/palette.js'

const DEFAULT_COLOR = '#ffffff'
const TAU = Math.PI * 2
const DISTRIBUTION_COORDINATE = {
  angular: 'angleProgress',
  radial: 'radialProgress',
  layer: 'layerProgress',
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function normalizeColor(color) {
  return /^#[\da-f]{6}$/i.test(color || '') ? color : DEFAULT_COLOR
}

function toRgba(color, opacity) {
  const normalized = normalizeColor(color)
  const red = Number.parseInt(normalized.slice(1, 3), 16)
  const green = Number.parseInt(normalized.slice(3, 5), 16)
  const blue = Number.parseInt(normalized.slice(5, 7), 16)
  return `rgba(${red}, ${green}, ${blue}, ${opacity})`
}

function normalizedOptions(colorConfig) {
  return {
    direction: clamp(Number(colorConfig?.direction) || 0, 0, 360),
    distribution: ['sequential', 'angular', 'radial', 'layer'].includes(colorConfig?.distribution)
      ? colorConfig.distribution
      : 'sequential',
    interpolation: colorConfig?.interpolation === 'stepped' ? 'stepped' : 'smooth',
    offset: clamp(Number(colorConfig?.offset) || 0, 0, 1),
    opacityVariation: clamp(Number(colorConfig?.opacityVariation) || 0, 0, 1),
    reverse: colorConfig?.reverse === true,
  }
}

function createGradient(context, sampleColor, paletteLength, width, height, options, opacity) {
  const centerX = width / 2
  const centerY = height / 2
  const direction = options.direction * Math.PI / 180
  let gradient

  if (options.distribution === 'angular' && typeof context.createConicGradient === 'function') {
    gradient = context.createConicGradient(direction, centerX, centerY)
  } else if (options.distribution === 'radial' && typeof context.createRadialGradient === 'function') {
    gradient = context.createRadialGradient(
      centerX,
      centerY,
      0,
      centerX,
      centerY,
      Math.hypot(width / 2, height / 2),
    )
  } else {
    const directionX = Math.cos(direction)
    const directionY = Math.sin(direction)
    const halfLength = Math.abs(directionX) * width / 2 + Math.abs(directionY) * height / 2
    gradient = context.createLinearGradient(
      centerX - directionX * halfLength,
      centerY - directionY * halfLength,
      centerX + directionX * halfLength,
      centerY + directionY * halfLength,
    )
  }

  const stopCount = Math.max(32, Math.min(96, paletteLength * 12))
  for (let index = 0; index <= stopCount; index += 1) {
    const position = index / stopCount
    const alphaWave = 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(position * TAU))
    const stopOpacity = opacity * (1 - options.opacityVariation * alphaWave * 0.7)
    const color = sampleColor(position)
    gradient.addColorStop(position, toRgba(color, stopOpacity))
  }

  return gradient
}

export function createColorResolver(context, colorConfig, width, height) {
  const mode = ['single', 'multi', 'gradient'].includes(colorConfig?.mode)
    ? colorConfig.mode
    : 'single'
  const opacity = clamp(Number.isFinite(colorConfig?.opacity) ? colorConfig.opacity : 1, 0, 1)
  const lineColor = normalizeColor(colorConfig?.lineColor)
  const fillColor = normalizeColor(colorConfig?.fillColor)
  const palette = Array.isArray(colorConfig?.palette)
    ? colorConfig.palette.map(normalizeColor)
    : []
  const activePalette = palette.length > 0 ? palette : [lineColor, fillColor]
  const gradientPalette = [lineColor, ...activePalette, fillColor]
  const options = normalizedOptions(colorConfig)
  const linePalette = createPaletteSampler([lineColor, ...activePalette], options)
  const fillPalette = createPaletteSampler([fillColor, ...activePalette], options)
  const sampleGradient = createPaletteSampler(gradientPalette, options)
  const gradient = mode === 'gradient'
    ? createGradient(
      context,
      sampleGradient,
      gradientPalette.length,
      width,
      height,
      options,
      opacity,
    )
    : null

  function getProgress(progress, coordinates) {
    const coordinateKey = DISTRIBUTION_COORDINATE[options.distribution]
    return coordinateKey && Number.isFinite(coordinates?.[coordinateKey])
      ? coordinates[coordinateKey]
      : clamp(Number.isFinite(progress) ? progress : 0, 0, 1)
  }

  function getOpacity(progress, variation) {
    const variationAmount = clamp(
      Math.abs(Number(variation) || 0) * 0.35
        + options.opacityVariation * (0.2 + 0.8 * Math.abs(Math.sin(progress * TAU))),
      0,
      1,
    )
    return opacity * (1 - variationAmount * 0.65)
  }

  return function colorAt(progress, variation = 0, target = 'line', coordinates = {}) {
    const mappedProgress = getProgress(progress, coordinates)
    if (mode === 'gradient' && options.distribution !== 'layer') return gradient

    const selectedColor = mode === 'single'
      ? (target === 'fill' ? fillColor : lineColor)
      : (target === 'fill' ? fillPalette : linePalette)(mappedProgress + variation)

    return toRgba(selectedColor, getOpacity(mappedProgress, variation))
  }
}

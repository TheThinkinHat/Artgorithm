import {
  DEFAULT_COLOR_CONFIG,
  PATTERN_GENERATORS,
} from '../generators/patterns/index.js'
import {
  PARTICLE_GENERATORS,
} from '../generators/particles/index.js'
import {
  FRACTAL_GENERATORS,
} from '../generators/fractals/index.js'
import {
  MAX_PALETTE_COLORS,
  MIN_PALETTE_COLORS,
  PALETTE_PRESETS,
} from './palette.js'
import { normalizeQualityMode } from './renderQuality.js'

export const MAX_SEED_LENGTH = 64
export const MAX_CANVAS_DIMENSION = 4096
export const MIN_CANVAS_DIMENSION = 256
export const CONFIGURATION_VERSION = 1

export const GENERATORS_BY_CATEGORY = {
  patterns: PATTERN_GENERATORS,
  particles: PARTICLE_GENERATORS,
  fractals: FRACTAL_GENERATORS,
}

export function isValidColor(value) {
  return typeof value === 'string' && /^#[\da-f]{6}$/i.test(value)
}

export function isValidSeed(value) {
  if (typeof value === 'number') {
    return Number.isInteger(value) && value >= 0 && value <= 0xffffffff
  }
  return typeof value === 'string' && value.length <= MAX_SEED_LENGTH
}

export function normalizeSeed(value, fallback = 24681357) {
  return isValidSeed(value) ? value : fallback
}

export function normalizeParameters(savedParameters, generators) {
  return Object.fromEntries(
    generators.map((generator) => {
      const saved = savedParameters?.[generator.id]
      const parameters = Object.fromEntries(
        generator.controls.map((control) => {
          const value = saved?.[control.key]
          if (control.options) {
            const optionIsValid = control.options.some(([option]) => option === value)
            return [control.key, optionIsValid ? value : generator.defaults[control.key]]
          }

          if (control.type === 'toggle') {
            return [control.key, typeof value === 'boolean' ? value : generator.defaults[control.key]]
          }

          if (control.type === 'color') {
            return [control.key, isValidColor(value) ? value : generator.defaults[control.key]]
          }

          if (!Number.isFinite(value)) return [control.key, generator.defaults[control.key]]
          const clampedValue = Math.min(control.max, Math.max(control.min, value))
          const snappedValue = control.min
            + Math.round((clampedValue - control.min) / control.step) * control.step
          return [control.key, Number(snappedValue.toFixed(5))]
        }),
      )
      return [generator.id, parameters]
    }),
  )
}

export function normalizeGeneratorParameters(saved, generator) {
  if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null
  const normalized = normalizeParameters({ [generator.id]: saved }, [generator])[generator.id]
  for (const control of generator.controls) {
    if (!Object.hasOwn(saved, control.key)) return null
    const value = saved[control.key]
    if (control.options && !control.options.some(([option]) => option === value)) return null
    if ((control.type === 'range' || control.type === 'number')
      && (!Number.isFinite(value) || value < control.min || value > control.max)) return null
    if (control.type === 'toggle' && typeof value !== 'boolean') return null
    if (control.type === 'color' && !isValidColor(value)) return null
  }
  return normalized
}

export function normalizeColors(savedColors) {
  const savedPalette = Array.isArray(savedColors?.palette)
    ? savedColors.palette.filter(isValidColor).slice(0, MAX_PALETTE_COLORS)
    : []
  const palette = savedPalette.length >= MIN_PALETTE_COLORS
    ? savedPalette
    : DEFAULT_COLOR_CONFIG.palette.slice()

  const opacity = Number.isFinite(savedColors?.opacity)
    ? Math.min(1, Math.max(0, savedColors.opacity))
    : DEFAULT_COLOR_CONFIG.opacity
  const opacityVariation = Number.isFinite(savedColors?.opacityVariation)
    ? Math.min(1, Math.max(0, savedColors.opacityVariation))
    : DEFAULT_COLOR_CONFIG.opacityVariation

  return {
    mode: ['single', 'multi', 'gradient'].includes(savedColors?.mode)
      ? savedColors.mode
      : DEFAULT_COLOR_CONFIG.mode,
    lineColor: isValidColor(savedColors?.lineColor)
      ? savedColors.lineColor
      : DEFAULT_COLOR_CONFIG.lineColor,
    fillColor: isValidColor(savedColors?.fillColor)
      ? savedColors.fillColor
      : DEFAULT_COLOR_CONFIG.fillColor,
    palette,
    palettePreset: PALETTE_PRESETS.some(({ id }) => id === savedColors?.palettePreset)
      ? savedColors.palettePreset
      : savedColors?.palettePreset === 'custom'
        ? 'custom'
        : DEFAULT_COLOR_CONFIG.palettePreset,
    opacity: Number(opacity.toFixed(2)),
    opacityVariation: Number((Math.round(opacityVariation / 0.05) * 0.05).toFixed(2)),
    direction: Number.isFinite(savedColors?.direction)
      ? Math.round(Math.min(360, Math.max(0, savedColors.direction)))
      : DEFAULT_COLOR_CONFIG.direction,
    offset: Number.isFinite(savedColors?.offset)
      ? Number((Math.round(Math.min(1, Math.max(0, savedColors.offset)) / 0.01) * 0.01).toFixed(2))
      : DEFAULT_COLOR_CONFIG.offset,
    distribution: ['sequential', 'angular', 'radial', 'layer'].includes(savedColors?.distribution)
      ? savedColors.distribution
      : DEFAULT_COLOR_CONFIG.distribution,
    interpolation: ['smooth', 'stepped'].includes(savedColors?.interpolation)
      ? savedColors.interpolation
      : DEFAULT_COLOR_CONFIG.interpolation,
    reverse: savedColors?.reverse === true,
  }
}

export function normalizeCanvasSettings(savedCanvas) {
  return {
    width: Number.isInteger(savedCanvas?.width)
      && savedCanvas.width >= MIN_CANVAS_DIMENSION
      && savedCanvas.width <= MAX_CANVAS_DIMENSION
      ? savedCanvas.width
      : 1200,
    height: Number.isInteger(savedCanvas?.height)
      && savedCanvas.height >= MIN_CANVAS_DIMENSION
      && savedCanvas.height <= MAX_CANVAS_DIMENSION
      ? savedCanvas.height
      : 800,
    background: isValidColor(savedCanvas?.background) ? savedCanvas.background : '#111318',
    zoom: Number.isFinite(savedCanvas?.zoom) && savedCanvas.zoom >= 0.25 && savedCanvas.zoom <= 2
      ? savedCanvas.zoom
      : 1,
  }
}

export function validatePreset(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null
  if (value.version !== CONFIGURATION_VERSION) return null
  const generators = GENERATORS_BY_CATEGORY[value.category]
  const generator = generators?.find(({ id }) => id === value.generatorId)
  if (!generator || typeof value.name !== 'string' || value.name.trim().length === 0) return null
  if (typeof value.id !== 'string' || value.id.length === 0) return null
  if (!isValidSeed(value.seed) || !Number.isFinite(Date.parse(value.createdAt))) return null
  if (typeof value.thumbnail !== 'string'
    || !/^data:image\/(?:jpeg|png);base64,/.test(value.thumbnail)
    || value.thumbnail.length > 1_000_000) return null
  const parameters = normalizeGeneratorParameters(value.parameters, generator)
  if (!parameters) return null
  const rawColors = value.colors
  if (!rawColors || !['single', 'multi', 'gradient'].includes(rawColors.mode)
    || !isValidColor(rawColors.lineColor) || !isValidColor(rawColors.fillColor)
    || !Array.isArray(rawColors.palette)
    || rawColors.palette.length < MIN_PALETTE_COLORS
    || rawColors.palette.length > MAX_PALETTE_COLORS
    || !rawColors.palette.every(isValidColor)
    || !(rawColors.palettePreset === 'custom'
      || PALETTE_PRESETS.some(({ id }) => id === rawColors.palettePreset))
    || !Number.isFinite(rawColors.opacity) || rawColors.opacity < 0 || rawColors.opacity > 1
    || !Number.isFinite(rawColors.opacityVariation)
    || rawColors.opacityVariation < 0 || rawColors.opacityVariation > 1
    || !Number.isFinite(rawColors.direction) || rawColors.direction < 0 || rawColors.direction > 360
    || !Number.isFinite(rawColors.offset) || rawColors.offset < 0 || rawColors.offset > 1
    || !['sequential', 'angular', 'radial', 'layer'].includes(rawColors.distribution)
    || !['smooth', 'stepped'].includes(rawColors.interpolation)
    || typeof rawColors.reverse !== 'boolean') return null
  const canvas = normalizeCanvasSettings(value.canvas)
  if (!Number.isInteger(value.canvas?.width)
    || value.canvas.width < MIN_CANVAS_DIMENSION
    || value.canvas.width > MAX_CANVAS_DIMENSION
    || !Number.isInteger(value.canvas?.height)
    || value.canvas.height < MIN_CANVAS_DIMENSION
    || value.canvas.height > MAX_CANVAS_DIMENSION
    || !isValidColor(value.canvas.background)
    || !Number.isFinite(value.canvas.zoom)
    || value.canvas.zoom < 0.25
    || value.canvas.zoom > 2) return null
  if (!value.rendering || !Number.isFinite(value.rendering.pixelRatio)
    || value.rendering.pixelRatio <= 0 || value.rendering.pixelRatio > 2) return null
  if (value.rendering.quality !== undefined
    && normalizeQualityMode(value.rendering.quality) !== value.rendering.quality) return null

  return {
    version: CONFIGURATION_VERSION,
    id: value.id,
    name: value.name.trim().slice(0, 80),
    category: value.category,
    generatorId: value.generatorId,
    parameters,
    colors: normalizeColors(value.colors),
    canvas,
    seed: normalizeSeed(value.seed),
    rendering: {
      pixelRatio: Number.isFinite(value.rendering?.pixelRatio)
        ? Math.min(2, Math.max(1, value.rendering.pixelRatio))
        : 1,
      quality: normalizeQualityMode(value.rendering?.quality),
    },
    thumbnail: value.thumbnail,
    createdAt: new Date(value.createdAt).toISOString(),
  }
}

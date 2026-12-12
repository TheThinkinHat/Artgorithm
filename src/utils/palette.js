export const MAX_PALETTE_COLORS = 12
export const MIN_PALETTE_COLORS = 2

export const PALETTE_PRESETS = [
  { id: 'studio-mix', name: 'Studio mix', category: 'Vibrant', colors: ['#f4a17a', '#79caba', '#bd9df6'] },
  { id: 'festival', name: 'Festival', category: 'Vibrant', colors: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2'] },
  { id: 'soft-bloom', name: 'Soft bloom', category: 'Pastel', colors: ['#f6bdc0', '#f7ede2', '#b8e0d2', '#a9def9'] },
  { id: 'cotton-sky', name: 'Cotton sky', category: 'Pastel', colors: ['#cdb4db', '#ffc8dd', '#ffafcc', '#bde0fe'] },
  { id: 'electric-tide', name: 'Electric tide', category: 'Neon', colors: ['#00f5d4', '#00bbf9', '#f15bb5', '#fee440'] },
  { id: 'night-signal', name: 'Night signal', category: 'Neon', colors: ['#d000ff', '#7b2cff', '#00e5ff', '#baff29'] },
  { id: 'graphite', name: 'Graphite', category: 'Monochrome', colors: ['#17191f', '#555b66', '#a0a4af', '#f2f3f5'] },
  { id: 'silver-ink', name: 'Silver ink', category: 'Monochrome', colors: ['#20242c', '#596273', '#aab4c4', '#eef2f8'] },
  { id: 'desert', name: 'Desert', category: 'Earthy', colors: ['#6b4226', '#b66b3d', '#d59b62', '#e7cda5'] },
  { id: 'forest-floor', name: 'Forest floor', category: 'Earthy', colors: ['#263d2d', '#557153', '#a3a66a', '#d7c9a3'] },
  { id: 'tidal-pool', name: 'Tidal pool', category: 'Oceanic', colors: ['#073b4c', '#118ab2', '#06d6a0', '#caf0f8'] },
  { id: 'deep-sea', name: 'Deep sea', category: 'Oceanic', colors: ['#03045e', '#0077b6', '#48cae4', '#ade8f4'] },
  { id: 'ember', name: 'Ember', category: 'Warm', colors: ['#641220', '#b21e35', '#f25c54', '#ffba08'] },
  { id: 'golden-hour', name: 'Golden hour', category: 'Warm', colors: ['#8c2f39', '#e09f3e', '#f2cc8f', '#f4f1de'] },
  { id: 'glacier', name: 'Glacier', category: 'Cool', colors: ['#164e63', '#0e7490', '#67e8f9', '#e0f2fe'] },
  { id: 'violet-frost', name: 'Violet frost', category: 'Cool', colors: ['#312e81', '#6366f1', '#a5b4fc', '#e0e7ff'] },
]

const HEX_COLOR = /^#[\da-f]{6}$/i

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function hexChannels(color) {
  if (!HEX_COLOR.test(color || '')) return [255, 255, 255]
  return [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ]
}

function channelsToHex(channels) {
  return `#${channels.map((value) => value.toString(16).padStart(2, '0')).join('')}`
}

export function interpolateColor(startColor, endColor, amount) {
  const progress = clamp(Number.isFinite(amount) ? amount : 0, 0, 1)
  const start = hexChannels(startColor)
  const end = hexChannels(endColor)
  const channels = start.map((value, index) =>
    Math.round(value + (end[index] - value) * progress),
  )

  return channelsToHex(channels)
}

export function mapPaletteProgress(progress, { offset = 0, reverse = false } = {}) {
  let normalized = Number.isFinite(progress) ? progress : 0
  if (normalized < 0 || normalized > 1) {
    normalized = ((normalized % 1) + 1) % 1
  }
  let mapped = reverse ? 1 - normalized : normalized
  const normalizedOffset = clamp(Number.isFinite(offset) ? offset : 0, 0, 1)

  if (normalizedOffset > 0) {
    mapped = (mapped + normalizedOffset) % 1
  }

  return mapped
}

export function createPaletteSampler(palette, options = {}) {
  const colors = Array.isArray(palette) && palette.length > 0
    ? palette.filter((color) => HEX_COLOR.test(color || ''))
    : []
  const channels = colors.map(hexChannels)

  return function sample(progress) {
    if (colors.length === 0) return '#ffffff'
    if (colors.length === 1) return colors[0]

    const position = mapPaletteProgress(progress, options) * (colors.length - 1)
    const lowerIndex = Math.floor(position)
    const upperIndex = Math.min(colors.length - 1, lowerIndex + 1)

    if (options.interpolation === 'stepped' || lowerIndex === upperIndex) {
      return colors[lowerIndex]
    }

    const blendProgress = position - lowerIndex
    const blended = channels[lowerIndex].map((value, channelIndex) =>
      Math.round(value + (channels[upperIndex][channelIndex] - value) * blendProgress),
    )
    return channelsToHex(blended)
  }
}

export function samplePalette(palette, progress, options = {}) {
  return createPaletteSampler(palette, options)(progress)
}

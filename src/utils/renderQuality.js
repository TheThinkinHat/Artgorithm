export const DEFAULT_QUALITY_MODE = 'balanced'

export const QUALITY_MODES = [
  {
    id: 'performance',
    name: 'Performance',
    description: 'Lower particle density and fractal sampling for smoother interaction.',
    pixelRatioCap: 1,
    fractalPixelBudget: 450_000,
    particleCountScale: 0.55,
  },
  {
    id: 'balanced',
    name: 'Balanced',
    description: 'A practical balance of detail and responsiveness.',
    pixelRatioCap: 1.5,
    fractalPixelBudget: 1_000_000,
    particleCountScale: 0.8,
  },
  {
    id: 'high',
    name: 'High quality',
    description: 'Use higher canvas density and fractal sampling where available.',
    pixelRatioCap: 2,
    fractalPixelBudget: 1_500_000,
    particleCountScale: 1,
  },
]

const QUALITY_BY_ID = Object.fromEntries(QUALITY_MODES.map((mode) => [mode.id, mode]))

export function normalizeQualityMode(value) {
  return QUALITY_BY_ID[value] ? value : DEFAULT_QUALITY_MODE
}

export function getQualityProfile(value) {
  return QUALITY_BY_ID[normalizeQualityMode(value)]
}

export function getCanvasPixelRatio(devicePixelRatio, quality) {
  const deviceRatio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0
    ? devicePixelRatio
    : 1
  return Math.min(deviceRatio, getQualityProfile(quality).pixelRatioCap)
}

export function getEffectiveParticleParameters(parameters, quality) {
  const particleCount = Math.max(
    1,
    Math.floor(parameters.particleCount * getQualityProfile(quality).particleCountScale),
  )
  return particleCount === parameters.particleCount
    ? parameters
    : { ...parameters, particleCount }
}

export function getFractalRenderDimensions(width, height, quality) {
  const scale = Math.min(
    1,
    Math.sqrt(getQualityProfile(quality).fractalPixelBudget / (width * height)),
  )
  return {
    width: Math.max(1, Math.floor(width * scale)),
    height: Math.max(1, Math.floor(height * scale)),
  }
}

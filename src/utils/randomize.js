import { GENERATORS_BY_CATEGORY } from './configuration.js'
import { PALETTE_PRESETS } from './palette.js'
import { createRandomSeed, createSeededRandom } from './random.js'

const CATEGORY_KEYS = {
  patterns: ['currentGenerator', 'parameters'],
  particles: ['particleGenerator', 'particleParameters'],
  fractals: ['fractalGenerator', 'fractalParameters'],
}

const RANDOMIZATION_LIMITS = {
  complexity: 900,
  depth: 8,
  iterations: 180,
  particleCount: 1200,
}

function randomItem(items, random) {
  return items[Math.floor(random() * items.length)]
}

function randomizeControl(control, random) {
  if (control.options) return randomItem(control.options, random)[0]
  if (control.type === 'toggle') return random() >= 0.5
  if (control.type === 'color') {
    return randomItem(PALETTE_PRESETS.flatMap(({ colors }) => colors), random)
  }
  if (control.type !== 'range' && control.type !== 'number') return undefined

  const maximum = Math.min(control.max, RANDOMIZATION_LIMITS[control.key] ?? control.max)
  const range = Math.max(0, maximum - control.min)
  const value = control.min + range * (0.15 + random() * 0.7)
  const stepped = control.min + Math.round((value - control.min) / control.step) * control.step
  return Number(Math.min(maximum, stepped).toFixed(5))
}

function getActiveGenerator(state) {
  const generatorId = state.activeWorkspace === 'particles'
    ? state.particleGenerator
    : state.activeWorkspace === 'fractals'
      ? state.fractalGenerator
      : state.currentGenerator
  return GENERATORS_BY_CATEGORY[state.activeWorkspace]?.find(({ id }) => id === generatorId)
}

export function getParameterGroups(state) {
  return [...new Set((getActiveGenerator(state)?.controls ?? []).map(({ group }) => group).filter(Boolean))]
}

export function randomizeArtworkState(
  current,
  { mode = 'full', categories = [], seed = createRandomSeed() } = {},
) {
  const random = createSeededRandom(seed)
  const isFull = mode === 'full'
  const selected = new Set(categories)
  let next = { ...current }

  if (isFull || selected.has('generator')) {
    const category = randomItem(Object.keys(GENERATORS_BY_CATEGORY), random)
    const generator = randomItem(GENERATORS_BY_CATEGORY[category], random)
    const [generatorKey] = CATEGORY_KEYS[category]
    next = {
      ...next,
      activeWorkspace: category,
      [generatorKey]: generator.id,
    }
  } else if (!GENERATORS_BY_CATEGORY[next.activeWorkspace]) {
    next.activeWorkspace = 'patterns'
  }

  if (isFull || selected.has('seed')) next.seed = seed

  const generator = getActiveGenerator(next)
  if (generator && (isFull || generator.controls.some(({ group }) => selected.has(group)))) {
    const [generatorKey, parametersKey] = CATEGORY_KEYS[next.activeWorkspace]
    const generatorId = next[generatorKey]
    const existing = next[parametersKey][generatorId] ?? generator.defaults
    const parameters = { ...existing }
    for (const control of generator.controls) {
      if (isFull || selected.has(control.group)) {
        const value = randomizeControl(control, random)
        if (value !== undefined) parameters[control.key] = value
      }
    }
    next = {
      ...next,
      [parametersKey]: {
        ...next[parametersKey],
        [generatorId]: parameters,
      },
    }
  }

  if (isFull || selected.has('palette')) {
    const preset = randomItem(PALETTE_PRESETS, random)
    const mode = randomItem(['multi', 'gradient'], random)
    next.colors = {
      ...next.colors,
      mode,
      palette: preset.colors.slice(),
      palettePreset: preset.id,
      lineColor: preset.colors[0],
      fillColor: preset.colors[preset.colors.length - 1],
      direction: Math.floor(random() * 360),
      offset: Number(random().toFixed(2)),
      distribution: randomItem(['sequential', 'angular', 'radial', 'layer'], random),
    }
  }

  return next
}

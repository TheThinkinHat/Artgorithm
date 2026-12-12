import test from 'node:test'
import assert from 'node:assert/strict'
import { DEFAULT_APP_STATE } from '../hooks/useAppState.js'
import { PATTERN_GENERATORS } from '../generators/patterns/index.js'
import { PARTICLE_GENERATORS } from '../generators/particles/index.js'
import { FRACTAL_GENERATORS } from '../generators/fractals/index.js'
import {
  PRESET_STORAGE_KEY,
  PRESET_STORAGE_VERSION,
  readPresets,
  writePresets,
} from './presets.js'
import { randomizeArtworkState } from './randomize.js'
import {
  MAX_EXPORT_PIXELS,
  sanitizeFilename,
  validateExportDimensions,
} from './exportArtwork.js'
import { isValidSeed, normalizeSeed, validatePreset } from './configuration.js'
import { createSeededRandom } from './random.js'
import {
  GUIDE_STEPS,
  ONBOARDING_STORAGE_KEY,
  readOnboardingStatus,
  writeOnboardingStatus,
} from './onboarding.js'
import {
  getCanvasPixelRatio,
  getEffectiveParticleParameters,
  getFractalRenderDimensions,
  getQualityProfile,
  normalizeQualityMode,
} from './renderQuality.js'
import {
  CREATOR_HONEYCOMB_CONFIG,
  LANDING_HONEYCOMB_CONFIG,
  createHexGrid,
  getHoneycombPalette,
  getNearbyHexCells,
} from './hexGrid.js'
import {
  createParticleResetScheduler,
  PARTICLE_SLIDER_RESET_DELAY,
} from './particleResetScheduler.js'
import {
  clampFractalCenter,
  getFractalDragDimensions,
  getFractalOverscanDimensions,
  getFractalPanDelta,
  getFractalSpans,
  getPreviewLayerPlacement,
} from './fractalPan.js'
import { CREATOR_CONTENT } from '../content/landingContent.js'
import { readFileSync } from 'node:fs'

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial))
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    values,
  }
}

test('new installations start on Home and the onboarding guide covers all six topics', () => {
  assert.equal(DEFAULT_APP_STATE.activeWorkspace, 'home')
  assert.deepEqual(
    GUIDE_STEPS.map(({ title }) => title),
    [
      'Welcome to the Studio',
      'Explore Creative Tools',
      'Understand the Canvas',
      'Customize Your Artwork',
      'Generate and Experiment',
      'Save and Export',
    ],
  )
  assert.ok(GUIDE_STEPS.every(({ target }) => target.startsWith('[data-tour=')))
  assert.equal(GUIDE_STEPS[1].workspace, 'patterns')
})

test('hexagonal background grid retains geometry and addresses nearby cells', () => {
  const grid = createHexGrid(600, 400)
  assert.ok(grid.cells.length > 100)
  assert.equal(grid.map.size, grid.cells.length)
  assert.equal(grid.horizontalStep, Math.sqrt(3) * grid.size)
  assert.equal(grid.verticalStep, grid.size * 1.5)

  const candidates = getNearbyHexCells(grid, 300, 200)
  assert.ok(candidates.length > 0)
  assert.ok(candidates.every((cell) =>
    Math.hypot(cell.x - 300, cell.y - 200) < grid.size * 6,
  ))
})

test('fractal drag deltas follow the pointer in screen space', () => {
  const rightAndDown = getFractalPanDelta({
    deltaX: 100,
    deltaY: 50,
    rectWidth: 400,
    rectHeight: 300,
    width: 800,
    height: 600,
    zoom: 2,
    fractalType: 'mandelbrot',
  })

  assert.equal(rightAndDown.real, -0.45)
  assert.equal(rightAndDown.imaginary, -0.225)
})

test('particle reset scheduler batches slider edits and commits immediate controls once', () => {
  const timers = new Map()
  let nextTimer = 1
  let resetCount = 0
  const scheduler = createParticleResetScheduler(
    () => { resetCount += 1 },
    {
      setTimer: (callback, delay) => {
        const id = nextTimer
        nextTimer += 1
        timers.set(id, { callback, delay })
        return id
      },
      clearTimer: (id) => timers.delete(id),
    },
  )

  scheduler.begin()
  scheduler.end(false)
  scheduler.end(false)
  assert.equal(timers.size, 1)
  assert.equal([...timers.values()][0].delay, PARTICLE_SLIDER_RESET_DELAY)
  const sliderTimer = [...timers.keys()][0]
  timers.get(sliderTimer).callback()
  timers.delete(sliderTimer)
  assert.equal(resetCount, 1)

  scheduler.end(true)
  assert.equal(timers.size, 1)
  assert.equal([...timers.values()][0].delay, 0)
  const immediateTimer = [...timers.keys()][0]
  timers.get(immediateTimer).callback()
  assert.equal(resetCount, 2)
  scheduler.dispose()
})

test('onboarding completion and dismissal persist locally and can be restarted', () => {
  const storage = createStorage()
  assert.deepEqual(readOnboardingStatus(storage), { completed: false, dismissed: false })
  assert.equal(writeOnboardingStatus('completed', storage), true)
  assert.deepEqual(readOnboardingStatus(storage), { completed: true, dismissed: false })
  assert.equal(writeOnboardingStatus('dismissed', storage), true)
  assert.deepEqual(readOnboardingStatus(storage), { completed: true, dismissed: true })
  assert.ok(storage.values.has(ONBOARDING_STORAGE_KEY))
})

function createPreset(overrides = {}) {
  const generator = PATTERN_GENERATORS[0]
  return {
    version: 1,
    id: 'preset-1',
    name: 'Test spiral',
    category: 'patterns',
    generatorId: generator.id,
    parameters: { ...generator.defaults },
    colors: DEFAULT_APP_STATE.colors,
    canvas: DEFAULT_APP_STATE.canvas,
    seed: 'repeatable-seed',
    rendering: { pixelRatio: 1 },
    thumbnail: 'data:image/png;base64,AAAA',
    createdAt: new Date('2025-01-01T00:00:00.000Z').toISOString(),
    ...overrides,
  }
}

test('controlled randomization changes only selected parameter groups', () => {
  const state = structuredClone(DEFAULT_APP_STATE)
  state.activeWorkspace = 'patterns'
  const result = randomizeArtworkState(state, {
    mode: 'controlled',
    categories: ['Geometry'],
    seed: 987,
  })

  assert.equal(result.seed, state.seed)
  assert.deepEqual(result.colors, state.colors)
  assert.equal(result.activeWorkspace, state.activeWorkspace)
  assert.notEqual(result.parameters.spiral.scale, state.parameters.spiral.scale)
  assert.equal(result.parameters.spiral.variant, state.parameters.spiral.variant)
  assert.equal(result.parameters.spiral.complexity, state.parameters.spiral.complexity)
})

test('controlled seed randomization preserves the artwork configuration', () => {
  const state = structuredClone(DEFAULT_APP_STATE)
  state.activeWorkspace = 'patterns'
  const result = randomizeArtworkState(state, {
    mode: 'controlled',
    categories: ['seed'],
    seed: 4294967295,
  })

  assert.equal(result.seed, 4294967295)
  assert.equal(result.activeWorkspace, state.activeWorkspace)
  assert.deepEqual(result.parameters, state.parameters)
  assert.deepEqual(result.colors, state.colors)
})

test('full randomization selects valid generator parameters and a palette', () => {
  const result = randomizeArtworkState(structuredClone(DEFAULT_APP_STATE), { seed: 12345 })
  const selectedGenerator = result.activeWorkspace === 'patterns'
    ? result.parameters[result.currentGenerator]
    : result.activeWorkspace === 'particles'
      ? result.particleParameters[result.particleGenerator]
      : result.fractalParameters[result.fractalGenerator]
  const generatorList = result.activeWorkspace === 'patterns'
    ? PATTERN_GENERATORS
    : result.activeWorkspace === 'particles'
      ? PARTICLE_GENERATORS
      : FRACTAL_GENERATORS
  const generator = generatorList.find(({ id }) =>
    id === (result.activeWorkspace === 'patterns'
      ? result.currentGenerator
      : result.activeWorkspace === 'particles'
        ? result.particleGenerator
        : result.fractalGenerator),
  )

  assert.ok(generator)
  for (const control of generator.controls) {
    const value = selectedGenerator[control.key]
    if (control.type === 'range' || control.type === 'number') {
      assert.ok(value >= control.min && value <= control.max)
    } else if (control.options) {
      assert.ok(control.options.some(([option]) => option === value))
    }
  }
  assert.ok(result.colors.palette.length >= 2)
})

test('full randomization keeps particle and recursive density within safer limits', () => {
  for (let seed = 0; seed < 80; seed += 1) {
    const result = randomizeArtworkState(structuredClone(DEFAULT_APP_STATE), { seed })
    if (result.activeWorkspace === 'particles') {
      assert.ok(result.particleParameters[result.particleGenerator].particleCount <= 1200)
    }
    if (result.activeWorkspace === 'fractals') {
      const parameters = result.fractalParameters[result.fractalGenerator]
      assert.ok(parameters.depth === undefined || parameters.depth <= 8)
      assert.ok(parameters.iterations === undefined || parameters.iterations <= 180)
    }
  }
})

test('preset storage validates records and preserves data on quota errors', () => {
  const valid = createPreset()
  const storage = createStorage({
    [PRESET_STORAGE_KEY]: JSON.stringify({
      version: PRESET_STORAGE_VERSION,
      presets: [valid, { ...valid, id: '', name: '' }],
    }),
  })

  assert.deepEqual(readPresets(storage).presets.map(({ id }) => id), ['preset-1'])
  const failingStorage = {
    setItem() {
      throw new Error('Storage quota exceeded')
    },
  }
  const result = writePresets([valid], failingStorage)
  assert.equal(result.success, false)
  assert.match(result.error.message, /quota/)
})

test('invalid or unsupported preset collections are rejected without throwing', () => {
  const storage = createStorage({
    [PRESET_STORAGE_KEY]: JSON.stringify({ version: 999, presets: [] }),
  })
  const originalWarn = console.warn
  console.warn = () => {}
  let result
  try {
    result = readPresets(storage)
  } finally {
    console.warn = originalWarn
  }
  assert.deepEqual(result.presets, [])
  assert.ok(result.error)
})

test('string seeds are retained and drive deterministic random sequences', () => {
  assert.equal(isValidSeed('artist-42'), true)
  assert.equal(isValidSeed('x'.repeat(65)), false)
  assert.equal(normalizeSeed('artist-42'), 'artist-42')
  const firstRandom = createSeededRandom('artist-42')
  const secondRandom = createSeededRandom('artist-42')
  assert.deepEqual(
    Array.from({ length: 5 }, () => firstRandom()),
    Array.from({ length: 5 }, () => secondRandom()),
  )
})

test('preset validation rejects unsupported versions and malformed configuration', () => {
  const preset = createPreset()
  assert.equal(validatePreset(preset).rendering.quality, 'balanced')
  assert.equal(validatePreset({ ...preset, version: 99 }), null)
  assert.equal(validatePreset({ ...preset, colors: { ...preset.colors, palette: ['invalid'] } }), null)
  assert.equal(validatePreset({ ...preset, parameters: { ...preset.parameters, arms: 1000 } }), null)
  assert.equal(validatePreset({
    ...preset,
    rendering: { ...preset.rendering, quality: 'cinema' },
  }), null)
})

test('quality modes apply distinct canvas, fractal, and particle budgets', () => {
  const parameters = { particleCount: 1000, speed: 2 }
  assert.equal(normalizeQualityMode('unknown'), 'balanced')
  assert.equal(getCanvasPixelRatio(2, 'performance'), 1)
  assert.equal(getCanvasPixelRatio(2, 'balanced'), 1.5)
  assert.equal(getCanvasPixelRatio(3, 'high'), 2)
  assert.ok(getQualityProfile('performance').fractalPixelBudget
    < getQualityProfile('balanced').fractalPixelBudget)
  assert.ok(getEffectiveParticleParameters(parameters, 'performance').particleCount < 1000)
  assert.equal(getEffectiveParticleParameters(parameters, 'high'), parameters)
  for (const mode of ['performance', 'balanced', 'high']) {
    const dimensions = getFractalRenderDimensions(4096, 4096, mode)
    assert.ok(dimensions.width * dimensions.height <= getQualityProfile(mode).fractalPixelBudget)
  }
})

test('export dimension validation accepts 4K and rejects excessive pixel allocations', () => {
  assert.doesNotThrow(() => validateExportDimensions(3840, 2160))
  assert.throws(
    () => validateExportDimensions(4096, 4096),
    new RegExp(MAX_EXPORT_PIXELS.toLocaleString()),
  )
  assert.throws(() => validateExportDimensions(127, 720), /between/)
  assert.equal(sanitizeFilename('my-artwork'), 'my-artwork.png')
  assert.equal(sanitizeFilename('../unsafe:name.png'), '..-unsafe-name.png')
})

test('honeycomb configs preserve exact creator parameters and distinct dark/light palettes', () => {
  assert.deepEqual(CREATOR_HONEYCOMB_CONFIG, {
    hexRadius: 35,
    excitationRadius: 150,
    trailPersistence: 0.94,
  })
  assert.equal(LANDING_HONEYCOMB_CONFIG.hexRadius, 45)

  const darkPalette = getHoneycombPalette('dark')
  const lightPalette = getHoneycombPalette('light')
  assert.notEqual(darkPalette.background, lightPalette.background)
  assert.notEqual(darkPalette.baseStroke, lightPalette.baseStroke)
  assert.ok(lightPalette.background.startsWith('#f'))
})

test('fractal preview placement tracks pointer delta 1:1 and overscan covers viewport edges', () => {
  const { spanX, spanY } = getFractalSpans({
    width: 1200,
    height: 800,
    zoom: 2,
    fractalType: 'mandelbrot',
  })
  assert.equal(spanX, 1.8)
  assert.equal(spanY, 1.2)

  // Dragging 100px right on a 600px-wide display canvas should shift a 1200px logical layer by +200px.
  const delta = getFractalPanDelta({
    deltaX: 100,
    deltaY: -50,
    rectWidth: 600,
    rectHeight: 400,
    width: 1200,
    height: 800,
    zoom: 2,
    fractalType: 'mandelbrot',
  })
  const placement = getPreviewLayerPlacement({
    layerCenterReal: -0.5,
    layerCenterImag: 0,
    layerSpanX: spanX,
    layerSpanY: spanY,
    viewCenterReal: -0.5 + delta.real,
    viewCenterImag: 0 + delta.imaginary,
    viewSpanX: spanX,
    viewSpanY: spanY,
    width: 1200,
    height: 800,
  })
  assert.ok(Math.abs(placement.dx - 200) < 1e-9)
  assert.ok(Math.abs(placement.dy - (-100)) < 1e-9)
  assert.equal(placement.dw, 1200)
  assert.equal(placement.dh, 800)

  // A 2.4x overscan backdrop covers the entire [0..1200, 0..800] viewport even after a 40% drag.
  const overscanPlacement = getPreviewLayerPlacement({
    layerCenterReal: -0.5,
    layerCenterImag: 0,
    layerSpanX: spanX * 2.4,
    layerSpanY: spanY * 2.4,
    viewCenterReal: -0.5 + delta.real,
    viewCenterImag: 0 + delta.imaginary,
    viewSpanX: spanX,
    viewSpanY: spanY,
    width: 1200,
    height: 800,
  })
  assert.ok(overscanPlacement.dx <= 0)
  assert.ok(overscanPlacement.dy <= 0)
  assert.ok(overscanPlacement.dx + overscanPlacement.dw >= 1200)
  assert.ok(overscanPlacement.dy + overscanPlacement.dh >= 800)

  const clamped = clampFractalCenter('mandelbrot', -10, 10)
  assert.deepEqual(clamped, { centerReal: -2.5, centerImag: 1.5 })
  assert.ok(
    getFractalDragDimensions(1200, 800, 'performance').width
      < getFractalDragDimensions(1200, 800, 'high').width,
  )
  assert.ok(getFractalOverscanDimensions(1200, 800, 'balanced').width > 100)
})

test('Artgorithm branding and creator portrait web path are consistent across UI files', () => {
  assert.ok(CREATOR_CONTENT.portraitImage.startsWith('/assets/'))
  const brandedFiles = [
    'index.html',
    'src/components/home/LandingNav.jsx',
    'src/components/layout/TopBar.jsx',
    'src/components/home/AboutSection.jsx',
    'src/components/settings/SettingsWorkspace.jsx',
  ]
  for (const relativePath of brandedFiles) {
    const content = readFileSync(new URL(`../../${relativePath}`, import.meta.url), 'utf8')
    assert.ok(content.includes('Artgorithm'), `${relativePath} should include Artgorithm`)
    assert.ok(!/generative art playground/i.test(content), `${relativePath} should not contain old name`)
  }
})

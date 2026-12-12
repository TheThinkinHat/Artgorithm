import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_COLOR_CONFIG, PATTERN_GENERATORS } from './index.js'
import { createColorResolver } from '../../engine/colors.js'
import { renderCanvas } from '../../engine/renderer.js'
import {
  PALETTE_PRESETS,
  interpolateColor,
  samplePalette,
} from '../../utils/palette.js'
import { createSeededRandom } from '../../utils/random.js'

class RecordingContext {
  constructor() {
    this.commands = []
  }

  record(name, ...values) {
    this.commands.push([name, ...values])
  }

  save() { this.record('save') }
  restore() { this.record('restore') }
  translate(...values) { this.record('translate', ...values) }
  rotate(...values) { this.record('rotate', ...values) }
  beginPath() { this.record('beginPath') }
  moveTo(...values) { this.record('moveTo', ...values) }
  lineTo(...values) { this.record('lineTo', ...values) }
  closePath() { this.record('closePath') }
  stroke() { this.record('stroke') }
  fill() { this.record('fill') }
  fillRect(...values) { this.record('fillRect', ...values) }
  clearRect(...values) { this.record('clearRect', ...values) }
  arc(...values) { this.record('arc', ...values) }
  bezierCurveTo(...values) { this.record('bezierCurveTo', ...values) }

  createGradient(type, ...bounds) {
    const stops = []
    return {
      type,
      bounds,
      stops,
      addColorStop(offset, color) {
        stops.push([offset, color])
      },
    }
  }

  createLinearGradient(...bounds) {
    return this.createGradient('linear', ...bounds)
  }

  createConicGradient(...bounds) {
    return this.createGradient('conic', ...bounds)
  }

  createRadialGradient(...bounds) {
    return this.createGradient('radial', ...bounds)
  }
}

function renderGenerator(generator, seed, width, height, overrides = {}) {
  const context = new RecordingContext()
  renderCanvas(context, {
    width,
    height,
    background: '#101318',
    pattern: {
      generator,
      parameters: { ...generator.defaults, ...overrides },
      colors: DEFAULT_COLOR_CONFIG,
      seed,
      rendering: { pixelRatio: 2 },
    },
  })
  return context.commands
}

function containsOnlyFiniteCoordinates(commands) {
  return commands.every((command) =>
    command.slice(1).every((value) => typeof value !== 'number' || Number.isFinite(value)),
  )
}

test('seeded random sequences repeat and diverge for different seeds', () => {
  const first = createSeededRandom(42)
  const repeat = createSeededRandom(42)
  const alternate = createSeededRandom(43)
  const firstSequence = Array.from({ length: 8 }, () => first())

  assert.deepEqual(firstSequence, Array.from({ length: 8 }, () => repeat()))
  assert.notDeepEqual(firstSequence, Array.from({ length: 8 }, () => alternate()))
})

for (const generator of PATTERN_GENERATORS) {
  test(`${generator.name} renders deterministically at landscape and portrait sizes`, () => {
    for (const [width, height] of [[640, 420], [420, 640]]) {
      const firstRender = renderGenerator(generator, 987654, width, height)
      const repeatRender = renderGenerator(generator, 987654, width, height)
      const alternateSeed = renderGenerator(generator, 987655, width, height)

      assert.equal(firstRender[0][0], 'clearRect')
      assert.equal(firstRender[1][0], 'fillRect')
      assert.ok(firstRender.some(([name]) => name === 'stroke'))
      assert.ok(firstRender.some(([name]) => name === 'lineTo' || name === 'bezierCurveTo'))
      assert.ok(containsOnlyFiniteCoordinates(firstRender))
      assert.deepEqual(firstRender, repeatRender)
      assert.notDeepEqual(firstRender, alternateSeed)
    }
  })

  const variantControl = generator.controls.find((control) => control.key === 'variant')
  if (variantControl) {
    test(`${generator.name} variants produce distinct mathematical paths`, () => {
      const renders = variantControl.options.map(([variant]) =>
        renderGenerator(generator, 2468, 480, 360, { variant }),
      )

      renders.forEach((commands) => {
        assert.ok(commands.some(([name]) => name === 'stroke'))
        assert.ok(containsOnlyFiniteCoordinates(commands))
      })
      assert.equal(new Set(renders.map(JSON.stringify)).size, variantControl.options.length)
    })
  }
}

test('color resolver supports single, palette, gradient, and opacity modes', () => {
  const context = new RecordingContext()
  const base = {
    lineColor: '#112233',
    fillColor: '#445566',
    palette: ['#778899', '#aabbcc'],
    opacity: 0.5,
  }
  const singleColor = createColorResolver(context, { ...base, mode: 'single' }, 100, 100)
  const multiColor = createColorResolver(context, { ...base, mode: 'multi' }, 100, 100)
  const gradientColor = createColorResolver(context, { ...base, mode: 'gradient' }, 100, 100)
  const variedOpacity = createColorResolver(
    context,
    { ...base, mode: 'single', opacityVariation: 1 },
    100,
    100,
  )
  const directedGradient = createColorResolver(
    context,
    { ...base, mode: 'gradient', direction: 90 },
    100,
    100,
  )

  assert.equal(singleColor(0, 0, 'line'), 'rgba(17, 34, 51, 0.5)')
  assert.equal(singleColor(0, 0, 'fill'), 'rgba(68, 85, 102, 0.5)')
  assert.equal(multiColor(0, 0, 'line'), 'rgba(17, 34, 51, 0.5)')
  assert.equal(multiColor(0, 0, 'fill'), 'rgba(68, 85, 102, 0.5)')
  assert.equal(gradientColor(0), gradientColor(1))
  assert.equal(gradientColor(0).stops.length, 49)
  assert.notEqual(variedOpacity(0), variedOpacity(0.25))
  assert.notDeepEqual(directedGradient(0).bounds, gradientColor(0).bounds)
})

test('palette presets cover the requested categories and interpolate editable stops', () => {
  const categories = new Set(PALETTE_PRESETS.map(({ category }) => category))
  assert.deepEqual(
    [...categories].sort(),
    ['Cool', 'Earthy', 'Monochrome', 'Neon', 'Oceanic', 'Pastel', 'Vibrant', 'Warm'],
  )
  assert.equal(interpolateColor('#000000', '#ffffff', 0.5), '#808080')
  assert.equal(samplePalette(['#000000', '#ffffff'], 0.5), '#808080')
  assert.equal(samplePalette(['#000000', '#ffffff'], 0.5, { interpolation: 'stepped' }), '#000000')
  assert.equal(samplePalette(['#000000', '#ffffff'], 1.5), '#808080')
  assert.equal(samplePalette(['#000000', '#ffffff'], 0, { offset: 0.5 }), '#808080')
  assert.equal(samplePalette(['#000000', '#ffffff'], 0, { reverse: true }), '#ffffff')
})

test('palette distributions select angular, radial, and layer mapping', () => {
  const base = {
    mode: 'gradient',
    lineColor: '#112233',
    fillColor: '#445566',
    palette: ['#000000', '#ffffff'],
    opacity: 1,
  }
  const angular = createColorResolver(
    new RecordingContext(),
    { ...base, distribution: 'angular' },
    120,
    80,
  )
  const radial = createColorResolver(
    new RecordingContext(),
    { ...base, distribution: 'radial' },
    120,
    80,
  )
  const layer = createColorResolver(
    new RecordingContext(),
    { ...base, distribution: 'layer' },
    120,
    80,
  )

  assert.equal(angular(0), angular(1))
  assert.equal(angular(0).type, 'conic')
  assert.equal(radial(0).type, 'radial')
  assert.match(layer(0.1, 0, 'line', { layerProgress: 1 }), /255, 255, 255/)
})

test('generator controls expose resettable schemas with ranges and types', () => {
  for (const generator of PATTERN_GENERATORS) {
    assert.ok(generator.controls.length > 0)
    for (const control of generator.controls) {
      assert.ok(control.label)
      assert.ok(control.group)
      assert.ok(control.description)
      if (control.type === 'range' || control.type === 'number') {
        assert.ok(control.min < control.max)
        assert.ok(control.step > 0)
        assert.ok(generator.defaults[control.key] >= control.min)
        assert.ok(generator.defaults[control.key] <= control.max)
      } else if (control.options) {
        assert.ok(control.options.some(([option]) => option === generator.defaults[control.key]))
      }
    }
  }
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { drawFractalTree } from './fractalTree.js'
import { createEscapeTimeRenderer } from './fractalPixels.js'
import { drawRecursivePattern } from './recursivePatterns.js'
import { DEFAULT_COLOR_CONFIG } from '../patterns/index.js'
import { FRACTAL_GENERATORS } from './index.js'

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
  strokeRect(...values) { this.record('strokeRect', ...values) }

  createLinearGradient(...bounds) {
    return { bounds, addColorStop() {} }
  }

  createConicGradient(...bounds) {
    return { bounds, addColorStop() {} }
  }

  createRadialGradient(...bounds) {
    return { bounds, addColorStop() {} }
  }
}

test('fractal trees are seeded recursive paths with finite coordinates', () => {
  const generator = FRACTAL_GENERATORS.find(({ id }) => id === 'tree')
  const render = (seed) => {
    const context = new RecordingContext()
    drawFractalTree(context, {
      width: 480,
      height: 360,
      parameters: generator.defaults,
      colors: DEFAULT_COLOR_CONFIG,
      seed,
    })
    return context.commands
  }

  const first = render(123)
  assert.deepEqual(first, render(123))
  assert.notDeepEqual(first, render(124))
  assert.ok(first.filter(([name]) => name === 'stroke').length > 100)
  assert.ok(first.flat().every((value) => typeof value !== 'number' || Number.isFinite(value)))
})

test('recursive geometric modes produce distinct recursively subdivided paths', () => {
  const generator = FRACTAL_GENERATORS.find(({ id }) => id === 'recursive')
  const renders = ['sierpinski', 'squares', 'branching'].map((variant) => {
    const context = new RecordingContext()
    drawRecursivePattern(context, {
      width: 420,
      height: 320,
      parameters: { ...generator.defaults, variant },
      colors: DEFAULT_COLOR_CONFIG,
      seed: 56,
    })
    return context.commands
  })

  assert.equal(new Set(renders.map(JSON.stringify)).size, 3)
  assert.ok(renders.every((commands) => commands.length > 30))
})

test('Mandelbrot escape-time rendering marks set interior and exterior pixels', () => {
  const width = 64
  const height = 48
  const data = new Uint8ClampedArray(width * height * 4)
  const renderRows = createEscapeTimeRenderer({
    width,
    height,
    parameters: FRACTAL_GENERATORS.find(({ id }) => id === 'mandelbrot').defaults,
    fractalType: 'mandelbrot',
    colors: DEFAULT_COLOR_CONFIG,
    background: '#111318',
  })

  renderRows(data, 0, height)
  const centerIndex = (24 * width + 32) * 4
  const outsideIndex = (24 * width + 63) * 4
  assert.deepEqual([...data.slice(centerIndex, centerIndex + 4)], [17, 19, 24, 255])
  assert.notDeepEqual([...data.slice(outsideIndex, outsideIndex + 3)], [17, 19, 24])
})

test('Julia constants change the complex escape-time image', () => {
  const width = 48
  const height = 40
  const generator = FRACTAL_GENERATORS.find(({ id }) => id === 'julia')
  const render = (constantReal, constantImag) => {
    const data = new Uint8ClampedArray(width * height * 4)
    const renderRows = createEscapeTimeRenderer({
      width,
      height,
      parameters: { ...generator.defaults, constantReal, constantImag },
      fractalType: 'julia',
      colors: DEFAULT_COLOR_CONFIG,
      background: '#111318',
    })
    renderRows(data, 0, height)
    return data
  }

  assert.notDeepEqual(render(-0.7, 0.27), render(0.285, 0.01))
})

test('escape-time rendering preserves alpha for transparent fractal backgrounds', () => {
  const width = 64
  const height = 48
  const data = new Uint8ClampedArray(width * height * 4)
  const renderRows = createEscapeTimeRenderer({
    width,
    height,
    parameters: FRACTAL_GENERATORS.find(({ id }) => id === 'mandelbrot').defaults,
    fractalType: 'mandelbrot',
    colors: DEFAULT_COLOR_CONFIG,
    background: null,
  })

  renderRows(data, 0, height)
  const centerAlpha = data[(24 * width + 32) * 4 + 3]
  const exteriorAlpha = data[(24 * width + 63) * 4 + 3]
  assert.equal(centerAlpha, 0)
  assert.ok(exteriorAlpha > 0 && exteriorAlpha < 255)
})

test('fractal generators expose valid defaults for every parameter control', () => {
  for (const generator of FRACTAL_GENERATORS) {
    for (const control of generator.controls) {
      assert.ok(control.label)
      assert.ok(control.group)
      if (control.type === 'range') {
        assert.ok(control.min < control.max)
        assert.ok(control.step > 0)
        assert.ok(generator.defaults[control.key] >= control.min)
        assert.ok(generator.defaults[control.key] <= control.max)
      } else {
        assert.ok(control.options.some(([option]) => option === generator.defaults[control.key]))
      }
    }
  }
})

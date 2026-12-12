import { renderCanvas } from '../engine/renderer.js'
import { PARTICLE_GENERATOR_BY_ID } from '../generators/particles/index.js'
import {
  createParticleSystem,
  drawParticleSystem,
  stepParticleSystem,
} from '../generators/particles/ParticleSystem.js'
import { FRACTAL_GENERATOR_BY_ID } from '../generators/fractals/index.js'
import { createEscapeTimeRenderer } from '../generators/fractals/fractalPixels.js'

export const MAX_EXPORT_PIXELS = 12_000_000
export const MAX_EXPORT_DIMENSION = 8192
export const MIN_EXPORT_DIMENSION = 128
const FRACTAL_ROWS_PER_FRAME = 4
const PARTICLE_EXPORT_STEPS = 60

export function validateExportDimensions(width, height) {
  if (!Number.isInteger(width) || !Number.isInteger(height)
    || width < MIN_EXPORT_DIMENSION || height < MIN_EXPORT_DIMENSION
    || width > MAX_EXPORT_DIMENSION || height > MAX_EXPORT_DIMENSION) {
    throw new Error(
      `Export dimensions must be between ${MIN_EXPORT_DIMENSION} and ${MAX_EXPORT_DIMENSION} pixels.`,
    )
  }
  if (width * height > MAX_EXPORT_PIXELS) {
    throw new Error(`Export size cannot exceed ${MAX_EXPORT_PIXELS.toLocaleString()} pixels.`)
  }
}

function createCanvas(width, height, transparent) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d', { alpha: transparent })
  if (!context) throw new Error('Unable to create the PNG export canvas.')
  return { canvas, context }
}

function nextFrame() {
  return new Promise((resolve) => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(resolve)
    else setTimeout(resolve, 0)
  })
}

function renderFractalInWorker({ width, height, parameters, generator, colors, background, onProgress }) {
  return new Promise((resolve, reject) => {
    let worker
    try {
      worker = new Worker(new URL('../generators/fractals/fractalWorker.js', import.meta.url), {
        type: 'module',
      })
    } catch (error) {
      reject(error)
      return
    }

    const jobId = 1
    worker.onmessage = (event) => {
      if (event.data.jobId !== jobId) return
      worker.terminate()
      onProgress(1)
      resolve(event.data.pixels)
    }
    worker.onerror = (event) => {
      event.preventDefault()
      worker.terminate()
      reject(new Error(event.message || 'The fractal export worker failed.'))
    }
    worker.postMessage({
      jobId,
      width,
      height,
      parameters,
      fractalType: generator.id,
      colors,
      background,
    })
  })
}

async function renderFractalFallback({ width, height, parameters, generator, colors, background, onProgress }) {
  const pixels = new Uint8ClampedArray(width * height * 4)
  const renderRows = createEscapeTimeRenderer({
    width,
    height,
    parameters,
    fractalType: generator.id,
    colors,
    background,
  })
  let lastReportedProgress = 0

  for (let row = 0; row < height; row += FRACTAL_ROWS_PER_FRAME) {
    const endRow = Math.min(height, row + FRACTAL_ROWS_PER_FRAME)
    renderRows(pixels, row, endRow)
    const progress = endRow / height
    if (progress - lastReportedProgress >= 0.02 || endRow === height) {
      lastReportedProgress = progress
      onProgress(progress)
    }
    await nextFrame()
  }
  return pixels
}

async function renderEscapeTimeFractal(context, configuration, options, onProgress) {
  const generator = FRACTAL_GENERATOR_BY_ID[configuration.generatorId]
  const background = options.transparent ? null : configuration.canvas.background
  let pixels

  try {
    pixels = await renderFractalInWorker({
      width: options.width,
      height: options.height,
      parameters: configuration.parameters,
      generator,
      colors: configuration.colors,
      background,
      onProgress,
    })
  } catch (error) {
    console.warn('Fractal export worker unavailable; using chunked rendering.', error)
    pixels = await renderFractalFallback({
      width: options.width,
      height: options.height,
      parameters: configuration.parameters,
      generator,
      colors: configuration.colors,
      background,
      onProgress,
    })
  }

  const { canvas: pixelCanvas, context: pixelContext } = createCanvas(
    options.width,
    options.height,
    true,
  )
  const image = pixelContext.createImageData(options.width, options.height)
  image.data.set(pixels)
  pixelContext.putImageData(image, 0, 0)
  if (!options.transparent) {
    context.fillStyle = configuration.canvas.background
    context.fillRect(0, 0, options.width, options.height)
  }
  context.drawImage(pixelCanvas, 0, 0)
}

export async function renderArtworkToCanvas(configuration, options, onProgress = () => {}) {
  validateExportDimensions(options.width, options.height)
  const { canvas, context } = createCanvas(options.width, options.height, options.transparent)
  const category = configuration.category

  if (category === 'patterns') {
    renderCanvas(context, {
      width: options.width,
      height: options.height,
      background: options.transparent ? null : configuration.canvas.background,
      pattern: {
        generator: configuration.generator,
        parameters: configuration.parameters,
        colors: configuration.colors,
        seed: configuration.seed,
        rendering: { pixelRatio: 1, export: true },
      },
    })
    onProgress(1)
    return canvas
  }

  if (category === 'particles') {
    const generator = PARTICLE_GENERATOR_BY_ID[configuration.generatorId]
    if (!generator) throw new Error('The selected particle generator is unavailable.')
    const system = createParticleSystem({
      mode: generator.mode,
      width: options.width,
      height: options.height,
      parameters: configuration.parameters,
      seed: configuration.seed,
    })
    for (let frame = 0; frame < PARTICLE_EXPORT_STEPS; frame += 1) {
      stepParticleSystem(system, configuration.parameters, 1)
    }
    if (!options.transparent) {
      context.fillStyle = configuration.canvas.background
      context.fillRect(0, 0, options.width, options.height)
    }
    drawParticleSystem(
      context,
      system,
      configuration.parameters,
      configuration.colors,
      options.transparent ? null : configuration.canvas.background,
    )
    onProgress(1)
    return canvas
  }

  const generator = FRACTAL_GENERATOR_BY_ID[configuration.generatorId]
  if (!generator) throw new Error('The selected fractal generator is unavailable.')
  if (typeof generator.render === 'function') {
    renderCanvas(context, {
      width: options.width,
      height: options.height,
      background: options.transparent ? null : configuration.canvas.background,
      pattern: {
        generator,
        parameters: configuration.parameters,
        colors: configuration.colors,
        seed: configuration.seed,
        rendering: { pixelRatio: 1, export: true },
      },
    })
    onProgress(1)
    return canvas
  }

  await renderEscapeTimeFractal(context, configuration, options, onProgress)
  return canvas
}

export async function createArtworkThumbnail(configuration) {
  const canvas = await renderArtworkToCanvas(configuration, {
    width: 320,
    height: 213,
    transparent: false,
  })
  return canvas.toDataURL('image/jpeg', 0.76)
}

export function createPngBlob(canvas) {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('The browser could not encode the PNG export.'))
    }, 'image/png')
  })
}

export function sanitizeFilename(filename) {
  const base = String(filename || 'generative-artwork')
    .trim()
    .replace(/\.png$/i, '')
    .replace(/[<>:"/\\|?*]/g, '-')
    .split('')
    .filter((character) => character.charCodeAt(0) >= 32 && character.charCodeAt(0) !== 127)
    .join('')
    .replace(/[. ]+$/g, '')
    .slice(0, 100)
  return `${base || 'generative-artwork'}.png`
}

export async function downloadArtwork(canvas, filename) {
  const blob = await createPngBlob(canvas)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = sanitizeFilename(filename)
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

const TAU = Math.PI * 2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function drawWaveLines(context, options) {
  const {
    width,
    height,
    parameters,
    colorAt,
    random,
    mode,
  } = options
  const count = Math.round(clamp(parameters.waves, 1, 24))
  const frequency = clamp(parameters.frequency, 0.25, 18)
  const amplitude = Math.min(width, height) * clamp(parameters.amplitude, 0.005, 0.4)
  const spacing = Math.min(width, height) * clamp(parameters.spacing, 0.01, 0.3)
  const pointCount = Math.round(clamp(parameters.complexity, 100, 2200))
  const horizontalExtent = width * clamp(parameters.scale, 0.2, 1.1)
  const verticalExtent = height * clamp(parameters.scale, 0.2, 1.1)

  for (let wave = 0; wave < count; wave += 1) {
    const baseOffset = (wave - (count - 1) / 2) * spacing
    const phaseJitter = random() * TAU * parameters.colorVariation * 0.16
    const phase = parameters.phase + wave * 0.42 + phaseJitter
    const variation = random() * parameters.colorVariation
    context.beginPath()

    if (mode === 'interference') {
      const vertical = wave % 2 === 1
      for (let point = 0; point <= pointCount; point += 1) {
        const progress = point / pointCount
        const along = (progress - 0.5) * (vertical ? verticalExtent : horizontalExtent)
        const interference = Math.sin(progress * frequency * TAU + phase)
          * Math.cos((baseOffset / Math.min(width, height)) * frequency * 2 + phase * 0.5)
        const crossWave = Math.sin(progress * frequency * TAU * 0.5 - phase) * 0.24
        const across = baseOffset + amplitude * (interference + crossWave)
        const x = vertical ? across : along
        const y = vertical ? along : across
        if (point === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
    } else {
      for (let point = 0; point <= pointCount; point += 1) {
        const progress = point / pointCount
        const x = (progress - 0.5) * horizontalExtent
        let displacement = Math.sin(progress * frequency * TAU + phase) * amplitude

        if (mode === 'layered') {
          displacement += Math.sin(progress * frequency * TAU * 0.5 - phase * 1.4)
            * amplitude * 0.42
        }

        const y = baseOffset + displacement
        if (point === 0) context.moveTo(x, y)
        else context.lineTo(x, y)
      }
    }

    const waveProgress = wave / Math.max(1, count - 1)
    context.strokeStyle = colorAt(waveProgress, variation, 'line', {
      angleProgress: wave / count,
      radialProgress: waveProgress,
      layerProgress: waveProgress,
    })
    context.lineWidth = parameters.lineWidth
    context.lineCap = 'round'
    context.stroke()
  }
}

function drawCircularWaves(context, options) {
  const { width, height, parameters, colorAt, random } = options
  const count = Math.round(clamp(parameters.waves, 2, 32))
  const pointCount = Math.round(clamp(parameters.complexity, 120, 2400))
  const maxRadius = Math.min(width, height) * clamp(parameters.scale, 0.2, 1.1) * 0.47
  const spacingScale = clamp(parameters.spacing / 0.075, 0.6, 1.4)
  const spacing = maxRadius * spacingScale / (count + 1)
  const amplitude = Math.min(width, height) * clamp(parameters.amplitude, 0.005, 0.4)

  for (let wave = 0; wave < count; wave += 1) {
    const phase = parameters.phase + random() * TAU * parameters.colorVariation * 0.12
    context.beginPath()
    for (let point = 0; point <= pointCount; point += 1) {
      const angle = (point / pointCount) * TAU
      const ripple = Math.sin(angle * parameters.frequency + phase) * amplitude * 0.34
        + Math.sin(angle * (parameters.frequency * 0.5 + 2) - phase) * amplitude * 0.15
      const radius = spacing * (wave + 1) + ripple
      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius
      if (point === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
    const waveProgress = wave / Math.max(1, count - 1)
    context.strokeStyle = colorAt(
      waveProgress,
      random() * parameters.colorVariation,
      'line',
      {
        angleProgress: wave / count,
        radialProgress: waveProgress,
        layerProgress: waveProgress,
      },
    )
    context.lineWidth = parameters.lineWidth
    context.stroke()
  }
}

function drawParametricWaves(context, options) {
  const { width, height, parameters, colorAt, random } = options
  const count = Math.round(clamp(parameters.waves, 1, 20))
  const pointCount = Math.round(clamp(parameters.complexity, 180, 2600))
  const radiusX = width * clamp(parameters.scale, 0.2, 1.1) * 0.43
  const radiusY = height * clamp(parameters.scale, 0.2, 1.1) * 0.43
    * (0.65 + clamp(parameters.amplitude, 0.005, 0.4))

  for (let wave = 0; wave < count; wave += 1) {
    const phase = parameters.phase + wave * parameters.spacing * 4 + random() * 0.08
    const ratio = Math.max(1, Math.round(parameters.frequency + wave % 3))
    context.beginPath()
    for (let point = 0; point <= pointCount; point += 1) {
      const angle = (point / pointCount) * TAU * Math.max(1, parameters.frequency)
      const x = Math.sin(angle + phase) * radiusX
      const y = Math.sin(angle * ratio + phase * 0.7) * radiusY
      if (point === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
    const waveProgress = wave / Math.max(1, count - 1)
    context.strokeStyle = colorAt(
      waveProgress,
      random() * parameters.colorVariation,
      'line',
      {
        angleProgress: wave / count,
        radialProgress: waveProgress,
        layerProgress: waveProgress,
      },
    )
    context.lineWidth = parameters.lineWidth
    context.stroke()
  }
}

export function drawWaves(context, { width, height, parameters, colors, seed }) {
  const random = createSeededRandom(seed)
  const colorAt = createColorResolver(context, colors, width, height)

  context.save()
  context.translate(width / 2, height / 2)
  context.rotate((parameters.rotation * Math.PI) / 180)

  const options = { width, height, parameters, colorAt, random }
  if (parameters.variant === 'circular') {
    drawCircularWaves(context, options)
  } else if (parameters.variant === 'parametric') {
    drawParametricWaves(context, options)
  } else {
    drawWaveLines(context, { ...options, mode: parameters.variant })
  }

  context.restore()
}

import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

const TAU = Math.PI * 2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function drawOrnamentalPetal(
  context,
  radius,
  length,
  angle,
  width,
  colorAt,
  progress,
  variation,
  fillMode,
  coordinates,
) {
  const cosine = Math.cos(angle)
  const sine = Math.sin(angle)
  const startX = cosine * radius
  const startY = sine * radius
  const tipRadius = radius + length
  const tipX = cosine * tipRadius
  const tipY = sine * tipRadius
  const curve = width * 0.86
  const controlOneRadius = radius + length * 0.24
  const controlTwoRadius = radius + length * 0.72

  context.beginPath()
  context.moveTo(startX, startY)
  context.bezierCurveTo(
    cosine * controlOneRadius - sine * curve,
    sine * controlOneRadius + cosine * curve,
    cosine * controlTwoRadius - sine * curve,
    sine * controlTwoRadius + cosine * curve,
    tipX,
    tipY,
  )
  context.bezierCurveTo(
    cosine * controlTwoRadius + sine * curve,
    sine * controlTwoRadius - cosine * curve,
    cosine * controlOneRadius + sine * curve,
    sine * controlOneRadius - cosine * curve,
    startX,
    startY,
  )
  context.closePath()

  if (fillMode !== 'outline') {
    context.fillStyle = colorAt(progress, variation, 'fill', coordinates)
    context.fill()
  }
  if (fillMode !== 'fill') {
    context.strokeStyle = colorAt(progress, variation, 'line', coordinates)
    context.stroke()
  }
}

export function drawMandala(context, { width, height, parameters, colors, seed }) {
  const random = createSeededRandom(seed)
  const colorAt = createColorResolver(context, colors, width, height)
  const symmetry = Math.round(clamp(parameters.symmetry, 4, 36))
  const rings = Math.round(clamp(parameters.rings, 1, 14))
  const petalsPerSegment = Math.round(clamp(parameters.petals, 1, 16))
  const maxRadius = Math.min(width, height) * clamp(parameters.scale, 0.1, 1.1) * 0.46
  const ringStep = maxRadius / (rings + 1)
  const curvature = clamp(parameters.curvature, 0.1, 1.4)
  const spacing = clamp(parameters.spacing, 0.01, 0.3)
  const rotation = (parameters.rotation * Math.PI) / 180
    + (random() - 0.5) * (TAU / symmetry) * 0.12
  const samplesPerLobe = 10

  context.save()
  context.translate(width / 2, height / 2)
  context.rotate(rotation)
  context.lineWidth = clamp(parameters.lineWidth, 0.25, 12)
  context.lineJoin = 'round'

  for (let ring = 0; ring < rings; ring += 1) {
    const radius = ringStep * (ring + 0.58)
    const petalLength = ringStep * (0.68 + spacing * 0.65)
    const petalWidth = petalLength * curvature * 0.33
    const ringVariation = (random() - 0.5) * 0.12
    const progress = ring / Math.max(1, rings - 1)

    for (let segment = 0; segment < symmetry; segment += 1) {
      const sectorAngle = (segment / symmetry) * TAU
      const segmentProgress = (ring * symmetry + segment) / (rings * symmetry)
      const variation = ringVariation + random() * parameters.colorVariation

      for (let petal = 0; petal < petalsPerSegment; petal += 1) {
        const angle = sectorAngle + ((petal + 0.5) / petalsPerSegment) * (TAU / symmetry)
        drawOrnamentalPetal(
          context,
          radius,
          petalLength,
          angle,
          petalWidth,
          colorAt,
          segmentProgress + progress * 0.08,
          variation,
          'both',
          {
            angleProgress: angle / TAU,
            radialProgress: radius / maxRadius,
            layerProgress: progress,
          },
        )
      }
    }

    const lobeCount = symmetry * petalsPerSegment
    const pointCount = lobeCount * samplesPerLobe
    context.beginPath()
    for (let point = 0; point <= pointCount; point += 1) {
      const angle = (point / pointCount) * TAU
      const wave = Math.sin(angle * lobeCount) * petalWidth * 0.22
      const waveTwo = Math.sin(angle * symmetry) * petalWidth * 0.12
      const contourRadius = radius + petalLength * 0.54 + wave + waveTwo
      const x = Math.cos(angle) * contourRadius
      const y = Math.sin(angle) * contourRadius
      if (point === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }
    context.closePath()
    context.strokeStyle = colorAt(progress, ringVariation, 'line', {
      radialProgress: radius / maxRadius,
      layerProgress: progress,
    })
    context.stroke()
  }

  const centerRadius = ringStep * 0.43
  context.beginPath()
  context.arc(0, 0, centerRadius, 0, TAU)
  context.strokeStyle = colorAt(0.5, 0, 'line', {
    radialProgress: 0,
    layerProgress: 0,
  })
  context.stroke()

  for (let point = 0; point < symmetry; point += 1) {
    const angle = (point / symmetry) * TAU
    const innerRadius = centerRadius * 1.12
    const outerRadius = ringStep * 0.92
    context.beginPath()
    context.moveTo(Math.cos(angle) * innerRadius, Math.sin(angle) * innerRadius)
    context.lineTo(Math.cos(angle) * outerRadius, Math.sin(angle) * outerRadius)
    context.strokeStyle = colorAt(point / symmetry, 0, 'line', {
      angleProgress: point / symmetry,
      radialProgress: 0.5,
      layerProgress: 0,
    })
    context.stroke()
  }

  context.restore()
}

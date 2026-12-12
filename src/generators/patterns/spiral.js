import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

const TAU = Math.PI * 2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

export function drawSpiral(context, { width, height, parameters, colors, seed }) {
  const random = createSeededRandom(seed)
  const colorAt = createColorResolver(context, colors, width, height)
  const centerX = width / 2
  const centerY = height / 2
  const maxRadius = Math.min(width, height) * clamp(parameters.scale, 0.1, 1) * 0.47
  const rotations = clamp(parameters.rotations, 1, 20)
  const tightness = clamp(parameters.tightness, 0.2, 3)
  const pointCount = Math.round(clamp(parameters.complexity, 120, 2400))
  const armCount = parameters.variant === 'double'
    ? 2
    : Math.round(clamp(parameters.arms, 1, 12))
  const lineWidth = clamp(parameters.lineWidth, 0.25, 12)

  context.save()
  context.translate(centerX, centerY)
  context.rotate((parameters.rotation * Math.PI) / 180 + random() * TAU)

  for (let arm = 0; arm < armCount; arm += 1) {
    const armOffset = (arm / armCount) * TAU
    const startRadius = maxRadius * (0.012 + (tightness - 0.4) * 0.07)
    const variation = random() * parameters.colorVariation * 0.22
    const armRotations = rotations * (
      parameters.variant === 'multi' && arm % 2 === 1 ? 1.12 : 1
    )

    context.beginPath()
    for (let point = 0; point <= pointCount; point += 1) {
      const progress = point / pointCount
      const angle = progress * armRotations * TAU + armOffset
      let radius
      if (parameters.variant === 'logarithmic') {
        const growth = Math.log(maxRadius / startRadius)
        radius = startRadius * Math.exp(growth * progress)
      } else {
        const theta = progress * armRotations * TAU
        const pitch = (maxRadius - startRadius) / (armRotations * TAU)
        radius = startRadius + pitch * theta
      }

      const x = Math.cos(angle) * radius
      const y = Math.sin(angle) * radius

      if (point === 0) context.moveTo(x, y)
      else context.lineTo(x, y)
    }

    const armProgress = arm / armCount
    context.strokeStyle = colorAt(armProgress, variation, 'line', {
      angleProgress: armProgress,
      radialProgress: 0.85,
      layerProgress: armProgress,
    })
    context.lineWidth = lineWidth
    context.lineCap = 'round'
    context.stroke()
  }

  context.restore()
}

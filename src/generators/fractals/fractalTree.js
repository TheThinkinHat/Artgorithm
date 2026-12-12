import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

function drawBranch(context, length, depth, maxDepth, parameters, random, colorAt) {
  const thickness = parameters.branchThickness * (depth + 1) / (maxDepth + 1)
  const progress = 1 - depth / Math.max(1, maxDepth)
  const color = colorAt(progress, progress, 'line')
  context.beginPath()
  context.moveTo(0, 0)
  context.lineTo(0, -length)
  context.strokeStyle = color
  context.lineWidth = Math.max(0.35, thickness)
  context.lineCap = 'round'
  context.stroke()

  if (depth <= 0) return

  const variation = parameters.branchingVariation * (random() - 0.5)
  const baseAngle = parameters.branchingAngle * Math.PI / 180
  const nextLength = length * parameters.lengthReduction
  context.save()
  context.translate(0, -length)
  context.save()
  context.rotate(-baseAngle + variation)
  drawBranch(context, nextLength, depth - 1, maxDepth, parameters, random, colorAt)
  context.restore()
  context.save()
  context.rotate(baseAngle + variation)
  drawBranch(context, nextLength, depth - 1, maxDepth, parameters, random, colorAt)
  context.restore()
  context.restore()
}

export function drawFractalTree(context, { width, height, parameters, colors, seed }) {
  const colorAt = createColorResolver(context, colors, width, height)
  const random = createSeededRandom(seed)
  const maxDepth = parameters.depth
  const initialLength = Math.min(width, height) * parameters.branchLength

  context.save()
  context.translate(width / 2, height * 0.96)
  context.rotate(parameters.rotation * Math.PI / 180)
  drawBranch(context, initialLength, maxDepth, maxDepth, parameters, random, colorAt)
  context.restore()
}

import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

function triangle(context, points, depth, maxDepth, colorAt) {
  const progress = 1 - depth / Math.max(1, maxDepth)
  if (depth === 0) {
    context.beginPath()
    context.moveTo(points[0], points[1])
    context.lineTo(points[2], points[3])
    context.lineTo(points[4], points[5])
    context.closePath()
    context.fillStyle = colorAt(progress, progress, 'fill')
    context.fill()
    return
  }

  const abX = (points[0] + points[2]) / 2
  const abY = (points[1] + points[3]) / 2
  const bcX = (points[2] + points[4]) / 2
  const bcY = (points[3] + points[5]) / 2
  const caX = (points[4] + points[0]) / 2
  const caY = (points[5] + points[1]) / 2

  triangle(context, [points[0], points[1], abX, abY, caX, caY], depth - 1, maxDepth, colorAt)
  triangle(context, [abX, abY, points[2], points[3], bcX, bcY], depth - 1, maxDepth, colorAt)
  triangle(context, [caX, caY, bcX, bcY, points[4], points[5]], depth - 1, maxDepth, colorAt)
}

function squares(context, size, depth, maxDepth, parameters, colorAt) {
  const progress = 1 - depth / Math.max(1, maxDepth)
  context.save()
  context.strokeStyle = colorAt(progress, progress, 'line')
  context.lineWidth = Math.max(0.4, parameters.lineWidth * (depth + 1) / (maxDepth + 1))
  context.strokeRect(-size / 2, -size / 2, size, size)
  if (depth === 0) {
    context.restore()
    return
  }

  const childSize = size * 0.47
  const offset = size * 0.265
  for (const xDirection of [-1, 1]) {
    for (const yDirection of [-1, 1]) {
      context.save()
      context.translate(xDirection * offset, yDirection * offset)
      context.rotate(parameters.rotation * Math.PI / 180)
      squares(context, childSize, depth - 1, maxDepth, parameters, colorAt)
      context.restore()
    }
  }
  context.restore()
}

function recursiveBranches(context, length, depth, maxDepth, parameters, random, colorAt) {
  const progress = 1 - depth / Math.max(1, maxDepth)
  context.beginPath()
  context.moveTo(0, 0)
  context.lineTo(0, -length)
  context.strokeStyle = colorAt(progress, progress, 'line')
  context.lineWidth = Math.max(0.4, parameters.lineWidth * (depth + 1) / (maxDepth + 1))
  context.stroke()
  if (depth === 0) return

  context.save()
  context.translate(0, -length)
  const angle = parameters.branchAngle * Math.PI / 180
  const variation = (random() - 0.5) * 0.12
  context.save()
  context.rotate(-angle + variation)
  recursiveBranches(context, length * 0.68, depth - 1, maxDepth, parameters, random, colorAt)
  context.restore()
  context.save()
  context.rotate(angle + variation)
  recursiveBranches(context, length * 0.68, depth - 1, maxDepth, parameters, random, colorAt)
  context.restore()
  context.restore()
}

export function drawRecursivePattern(context, { width, height, parameters, colors, seed }) {
  const colorAt = createColorResolver(context, colors, width, height)
  const size = Math.min(width, height) * parameters.scale
  const maxDepth = parameters.depth
  const random = createSeededRandom(seed)

  context.save()
  context.translate(width / 2, height / 2)
  if (parameters.variant === 'sierpinski') {
    const heightOffset = size * Math.sqrt(3) / 2
    triangle(context, [
      0, -heightOffset / 2,
      size / 2, heightOffset / 2,
      -size / 2, heightOffset / 2,
    ], maxDepth, maxDepth, colorAt)
  } else if (parameters.variant === 'squares') {
    context.rotate(parameters.rotation * Math.PI / 180)
    squares(context, size, maxDepth, maxDepth, parameters, colorAt)
  } else {
    context.translate(0, size * 0.46)
    context.rotate(parameters.rotation * Math.PI / 180)
    recursiveBranches(context, size * 0.32, maxDepth, maxDepth, parameters, random, colorAt)
  }
  context.restore()
}

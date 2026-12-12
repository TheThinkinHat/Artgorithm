import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'

const TAU = Math.PI * 2

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function drawPolygon(
  context,
  x,
  y,
  radius,
  sides,
  rotation,
  colorAt,
  progress,
  mode,
  variation,
  coordinates = {},
) {
  context.beginPath()
  for (let side = 0; side < sides; side += 1) {
    const angle = rotation + (side / sides) * TAU
    const pointX = x + Math.cos(angle) * radius
    const pointY = y + Math.sin(angle) * radius
    if (side === 0) context.moveTo(pointX, pointY)
    else context.lineTo(pointX, pointY)
  }
  context.closePath()

  if (mode !== 'outline') {
    context.fillStyle = colorAt(progress, variation, 'fill', coordinates)
    context.fill()
  }
  if (mode !== 'fill') {
    context.strokeStyle = colorAt(progress, variation, 'line', coordinates)
    context.stroke()
  }
}

function drawGrid(context, options, tessellated = false) {
  const { width, height, parameters, colorAt, random } = options
  const columns = Math.round(clamp(parameters.repetitions, 3, 36))
  const scale = clamp(parameters.scale, 0.2, 1.2)
  const fieldWidth = width * scale
  const fieldHeight = height * scale
  const rows = Math.min(48, Math.max(2, Math.ceil(columns * fieldHeight / fieldWidth)))
  const stepX = fieldWidth / columns
  const stepY = fieldHeight / rows
  const sides = Math.round(clamp(parameters.sides, 3, 12))

  for (let row = 0; row < rows; row += 1) {
    const rowOffset = tessellated && row % 2 === 1 ? stepX * 0.5 : 0
    for (let column = 0; column < columns; column += 1) {
      const x = -fieldWidth / 2 + (column + 0.5) * stepX + rowOffset
      const y = -fieldHeight / 2 + (row + 0.5) * stepY
      const variation = random() * parameters.colorVariation
      const gridSpacing = clamp(parameters.spacing / 0.1, 0.55, 1.35)
      const radius = Math.min(stepX, stepY) * (tessellated ? 0.49 : 0.36)
        * gridSpacing
        * (0.92 + random() * 0.16)
      const polygonSides = tessellated ? Math.max(3, sides) : sides
      drawPolygon(
        context,
        x,
        y,
        radius,
        polygonSides,
        parameters.rotation * Math.PI / 180 + (tessellated ? Math.PI / sides : 0),
        colorAt,
        (row * columns + column) / (rows * columns),
        parameters.fillMode,
        variation,
        {
          angleProgress: (Math.atan2(y, x) / TAU + 1) % 1,
          radialProgress: clamp(
            Math.hypot(x, y) / Math.hypot(fieldWidth / 2, fieldHeight / 2),
            0,
            1,
          ),
          layerProgress: (row * columns + column) / (rows * columns),
        },
      )
    }
  }
}

function drawRadialCopies(context, options, mode) {
  const { parameters, colorAt, random } = options
  const repetitions = Math.round(clamp(parameters.repetitions, 3, 48))
  const layers = Math.round(clamp(parameters.layers, 1, 12))
  const sides = Math.round(clamp(parameters.sides, 3, 12))
  const symmetry = Math.round(clamp(parameters.symmetry, 2, 32))
  const maxRadius = Math.min(options.width, options.height)
    * clamp(parameters.scale, 0.1, 1.2) * 0.44
  const spacing = clamp(parameters.spacing, 0.01, 0.3)
  const layerScales = Array.from(
    { length: layers },
    () => 0.94 + random() * 0.12,
  )

  if (mode === 'repeating') {
    for (let layer = layers - 1; layer >= 0; layer -= 1) {
      const layerSpread = clamp(spacing * 3.7 + 0.45, 0.55, 0.92)
      const radius = maxRadius * (1 - layer / (layers + 1) * layerSpread) * layerScales[layer]
      drawPolygon(
        context,
        0,
        0,
        radius,
        sides,
        parameters.rotation * Math.PI / 180 + layer * Math.PI / sides,
        colorAt,
        layer / Math.max(1, layers - 1),
        parameters.fillMode,
        random() * parameters.colorVariation,
        {
          angleProgress: 0,
          radialProgress: radius / maxRadius,
          layerProgress: layer / Math.max(1, layers - 1),
        },
      )
    }
    return
  }

  if (mode === 'radial') {
    const radialStep = maxRadius / (layers + 1)
    const polygonRadius = radialStep * clamp(spacing * 6, 0.18, 0.6)
    for (let spoke = 0; spoke < symmetry; spoke += 1) {
      const angle = (spoke / symmetry) * TAU
      for (let layer = 0; layer < layers; layer += 1) {
        const distance = radialStep * (layer + 1) * layerScales[layer]
        const variation = random() * parameters.colorVariation
        drawPolygon(
          context,
          Math.cos(angle) * distance,
          Math.sin(angle) * distance,
          polygonRadius * (0.92 + random() * 0.16),
          sides,
          angle + parameters.rotation * Math.PI / 180,
          colorAt,
          (spoke * layers + layer) / (symmetry * layers),
          parameters.fillMode,
          variation,
          {
            angleProgress: spoke / symmetry,
            radialProgress: distance / maxRadius,
            layerProgress: layer / Math.max(1, layers - 1),
          },
        )
      }
    }
    return
  }

  for (let layer = 0; layer < layers; layer += 1) {
    const orbitRadius = maxRadius * ((layer + 1) / layers) * 0.82 * layerScales[layer]
    const polygonRadius = Math.min(
      maxRadius * spacing * 2.8,
      orbitRadius * Math.sin(Math.PI / repetitions) * 0.88,
    )
    for (let repetition = 0; repetition < repetitions; repetition += 1) {
      const angle = (repetition / repetitions) * TAU + layer * 0.13
      const variation = random() * parameters.colorVariation
      drawPolygon(
        context,
        Math.cos(angle) * orbitRadius,
        Math.sin(angle) * orbitRadius,
        polygonRadius * (0.9 + random() * 0.2),
        sides,
        angle + parameters.rotation * Math.PI / 180,
        colorAt,
        (layer * repetitions + repetition) / (layers * repetitions),
        parameters.fillMode,
        variation,
        {
          angleProgress: repetition / repetitions,
          radialProgress: orbitRadius / maxRadius,
          layerProgress: layer / Math.max(1, layers - 1),
        },
      )
    }
  }
}

export function drawGeometric(context, { width, height, parameters, colors, seed }) {
  const random = createSeededRandom(seed)
  const colorAt = createColorResolver(context, colors, width, height)
  const options = { width, height, parameters, colorAt, random }

  context.save()
  context.translate(width / 2, height / 2)
  context.rotate((parameters.rotation * Math.PI) / 180 + random() * TAU)
  context.lineWidth = clamp(parameters.lineWidth, 0.25, 12)
  context.lineJoin = 'round'

  if (parameters.variant === 'grid') {
    drawGrid(context, options)
  } else if (parameters.variant === 'tessellation') {
    drawGrid(context, options, true)
  } else {
    drawRadialCopies(context, options, parameters.variant)
  }

  context.restore()
}

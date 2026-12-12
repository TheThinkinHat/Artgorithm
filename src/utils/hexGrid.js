export const DEFAULT_HEX_SIZE = 28

export const LANDING_HONEYCOMB_CONFIG = {
  hexRadius: 45,
  excitationRadius: 100,
  trailPersistence: 0.90,
}

export const CREATOR_HONEYCOMB_CONFIG = {
  hexRadius: 35,
  excitationRadius: 150,
  trailPersistence: 0.94,
}

export const HEX_ANGLES = Array.from(
  { length: 6 },
  (_, index) => (Math.PI / 3) * index - Math.PI / 6,
)

const HONEYCOMB_PALETTES = {
  dark: {
    background: '#06070b',
    baseStroke: 'rgba(255, 255, 255, 0.045)',
    baseHue: 250,
    hueAmplitude: 68,
    fillSaturation: 92,
    fillLightness: 58,
    fillAlphaScale: 0.22,
    strokeSaturation: 95,
    strokeLightness: 68,
    strokeAlphaBase: 0.2,
    strokeAlphaScale: 0.8,
    glowSaturation: 95,
    glowLightness: 62,
    glowAlphaScale: 0.85,
    glowBlur: 16,
    innerRingLightness: 82,
    innerRingAlphaScale: 0.55,
  },
  light: {
    background: '#f4f4f6',
    baseStroke: 'rgba(36, 41, 56, 0.075)',
    baseHue: 256,
    hueAmplitude: 42,
    fillSaturation: 56,
    fillLightness: 64,
    fillAlphaScale: 0.14,
    strokeSaturation: 62,
    strokeLightness: 48,
    strokeAlphaBase: 0.14,
    strokeAlphaScale: 0.52,
    glowSaturation: 60,
    glowLightness: 56,
    glowAlphaScale: 0.26,
    glowBlur: 10,
    innerRingLightness: 44,
    innerRingAlphaScale: 0.28,
  },
}

export function getHoneycombPalette(theme = 'dark') {
  return theme === 'light' ? HONEYCOMB_PALETTES.light : HONEYCOMB_PALETTES.dark
}

export function createHexGrid(width, height, size = DEFAULT_HEX_SIZE) {
  const safeWidth = Math.max(0, width)
  const safeHeight = Math.max(0, height)
  const horizontalStep = Math.sqrt(3) * size
  const verticalStep = size * 1.5
  const columnCount = Math.ceil(safeWidth / horizontalStep) + 2
  const rowCount = Math.ceil(safeHeight / verticalStep) + 2
  const cells = []
  const map = new Map()

  for (let row = -1; row < rowCount; row += 1) {
    const rowOffset = Math.abs(row) % 2 ? horizontalStep / 2 : 0

    for (let column = -1; column < columnCount; column += 1) {
      const cell = {
        column,
        row,
        x: column * horizontalStep + rowOffset,
        y: row * verticalStep,
        size,
      }
      cells.push(cell)
      map.set(`${column}:${row}`, cell)
    }
  }

  return {
    cells,
    map,
    size,
    width: safeWidth,
    height: safeHeight,
    horizontalStep,
    verticalStep,
  }
}

export function getNearbyHexCells(grid, x, y) {
  const column = Math.floor(x / grid.horizontalStep)
  const row = Math.floor(y / grid.verticalStep)
  const candidates = []

  for (let candidateColumn = column - 2; candidateColumn <= column + 2; candidateColumn += 1) {
    for (let candidateRow = row - 2; candidateRow <= row + 2; candidateRow += 1) {
      const cell = grid.map.get(`${candidateColumn}:${candidateRow}`)
      if (cell) candidates.push(cell)
    }
  }

  return candidates
}

export function drawHexagon(context, cell) {
  context.beginPath()
  for (let point = 0; point < 6; point += 1) {
    const angle = HEX_ANGLES[point]
    const x = cell.x + cell.size * Math.cos(angle)
    const y = cell.y + cell.size * Math.sin(angle)
    if (point === 0) context.moveTo(x, y)
    else context.lineTo(x, y)
  }
  context.closePath()
}

export function drawStaticHexGrid(context, grid, innerRadius, palette, { fillBackground = true } = {}) {
  if (!grid) return
  if (fillBackground) {
    context.fillStyle = palette.background
    context.fillRect(0, 0, grid.width, grid.height)
  } else {
    context.clearRect(0, 0, grid.width, grid.height)
  }
  context.strokeStyle = palette.baseStroke
  context.lineWidth = 1

  for (const cell of grid.cells) {
    drawHexagon(context, {
      ...cell,
      size: innerRadius,
    })
    context.stroke()
  }
}

export function drawLitHexCell(
  context,
  cell,
  innerRadius,
  energy,
  timeShift,
  palette,
  { drawInnerRing = true } = {},
) {
  const wave = Math.sin(((cell.phase + timeShift) * Math.PI) / 180)
  const hue = palette.baseHue + wave * palette.hueAmplitude

  drawHexagon(context, { ...cell, size: innerRadius })
  context.fillStyle = `hsla(${hue}, ${palette.fillSaturation}%, ${palette.fillLightness}%, ${energy * palette.fillAlphaScale})`
  context.fill()

  context.save()
  context.shadowColor = `hsla(${hue}, ${palette.glowSaturation}%, ${palette.glowLightness}%, ${energy * palette.glowAlphaScale})`
  context.shadowBlur = palette.glowBlur * energy
  context.lineWidth = 1 + energy * 1.4
  context.strokeStyle = `hsla(${hue}, ${palette.strokeSaturation}%, ${palette.strokeLightness}%, ${palette.strokeAlphaBase + energy * palette.strokeAlphaScale})`
  context.stroke()
  context.restore()

  if (drawInnerRing && energy > 0.45) {
    drawHexagon(context, {
      ...cell,
      size: innerRadius * 0.55,
    })
    context.strokeStyle = `hsla(${hue}, ${palette.strokeSaturation}%, ${palette.innerRingLightness}%, ${(energy - 0.45) * palette.innerRingAlphaScale})`
    context.lineWidth = 0.8
    context.stroke()
  }
}

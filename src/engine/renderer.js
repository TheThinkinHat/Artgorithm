import { clearCanvas } from './canvas.js'

export function renderCanvas(context, { width, height, background, pattern }) {
  clearCanvas(context, { width, height, background })

  const renderPattern = pattern?.generator?.render
  if (typeof renderPattern !== 'function') return

  renderPattern(context, {
    width,
    height,
    parameters: pattern.parameters,
    colors: pattern.colors,
    seed: pattern.seed,
    rendering: pattern.rendering,
  })
}

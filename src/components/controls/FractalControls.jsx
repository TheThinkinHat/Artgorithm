import { useState } from 'react'
import SchemaControlGroups from './SchemaControlGroups.jsx'
import PaletteEditor from './PaletteEditor.jsx'
import SeedControl from './SeedControl.jsx'

function FractalControls({
  generator,
  parameters,
  onParameterChange,
  onResetParameters,
  onResetView,
  onZoomChange,
  colors,
  onColorChange,
  onResetColors,
  background,
  onBackgroundChange,
  seed,
  onSeedChange,
  onCopySeed,
  onRegenerate,
}) {
  const [navigationOpen, setNavigationOpen] = useState(true)
  const navigable = generator.id === 'mandelbrot' || generator.id === 'julia'

  return (
    <>
      <SchemaControlGroups
        generator={generator}
        parameters={parameters}
        onParameterChange={onParameterChange}
        onResetParameters={onResetParameters}
      />
      {navigable && (
        <section className="property-section fractal-navigation">
          <details
            className="generator-control-group"
            open={navigationOpen}
            onToggle={(event) => setNavigationOpen(event.currentTarget.open)}
          >
            <summary>
              <span>View navigation</span>
              <small>{parameters.zoom.toFixed(1)}×</small>
            </summary>
            <div className="fractal-navigation__buttons">
              <button type="button" className="small-icon-button" onClick={() => onZoomChange(parameters.zoom / 1.5)} aria-label="Zoom out fractal">−</button>
              <button type="button" className="small-icon-button" onClick={() => onZoomChange(parameters.zoom * 1.5)} aria-label="Zoom in fractal">+</button>
              <button type="button" className="text-button" onClick={onResetView}>Reset view</button>
            </div>
            <p className="control-hint">Drag or focus the canvas and use arrow keys to pan. Coordinate controls provide precise positioning.</p>
          </details>
        </section>
      )}
      <section className="property-section">
        <button type="button" className="regenerate-button" onClick={onRegenerate}>
          Regenerate seed
        </button>
      </section>
      <PaletteEditor
        colors={colors}
        onColorChange={onColorChange}
        background={background}
        onBackgroundChange={onBackgroundChange}
        onResetColors={onResetColors}
      />
      <SeedControl seed={seed} onSeedChange={onSeedChange} onCopySeed={onCopySeed} />
    </>
  )
}

export default FractalControls

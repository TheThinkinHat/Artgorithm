import { useState } from 'react'
import GeneratorControls from '../canvas/GeneratorControls.jsx'
import Icon from '../ui/Icon.jsx'
import ParticleControls from '../controls/ParticleControls.jsx'
import FractalControls from '../controls/FractalControls.jsx'

const MIN_DIMENSION = 256
const MAX_DIMENSION = 4096

function DimensionField({ label, value, onCommit }) {
  const [draft, setDraft] = useState(String(value))

  function commit() {
    const dimension = Number(draft)
    if (Number.isInteger(dimension) && dimension >= MIN_DIMENSION && dimension <= MAX_DIMENSION) {
      onCommit(dimension)
      return
    }
    setDraft(String(value))
  }

  return (
    <label className="dimension-field">
      <span>{label}</span>
      <input
        type="number"
        min={MIN_DIMENSION}
        max={MAX_DIMENSION}
        step="1"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.currentTarget.blur()
        }}
        aria-label={`Canvas ${label.toLowerCase()}`}
      />
      <span className="dimension-field__unit">px</span>
    </label>
  )
}

function PropertiesPanel({
  workspace,
  canvas,
  onCanvasChange,
  onZoomChange,
  onResetCanvas,
  generator,
  parameters,
  onParameterChange,
  onResetParameters,
  colors,
  onColorChange,
  onResetColors,
  onRegenerate,
  seed,
  onSeedChange,
  onCopySeed,
  particleGenerator,
  particleParameters,
  onParticleParameterChange,
  onResetParticleParameters,
  particlePaused,
  onToggleParticlePaused,
  onRestartParticles,
  onClearParticleTrails,
  particleInteractionMode,
  onParticleInteractionModeChange,
  onParticleEditStart,
  onParticleEditEnd,
  fractalGenerator,
  fractalParameters,
  onFractalParameterChange,
  onResetFractalParameters,
  onResetFractalView,
  onFractalZoomChange,
}) {
  return (
    <aside className="properties-panel" aria-label="Canvas properties" data-tour="properties">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">INSPECTOR</span>
          <h2>Properties</h2>
        </div>
        <Icon name="sliders" size={17} />
      </div>

      <section className="property-section">
        <h3>Active workspace</h3>
        <div className="active-tool">
          <span className="active-tool__icon"><Icon name={workspace} size={17} /></span>
          <span>
            <strong>{workspace[0].toUpperCase() + workspace.slice(1)}</strong>
            <small>{workspace === 'patterns' ? 'Canvas workspace' : 'Creative workspace'}</small>
          </span>
          <span className="online-indicator" title="Workspace active" />
        </div>
      </section>

      {workspace === 'patterns' && (
        <GeneratorControls
          generator={generator}
          parameters={parameters}
          onParameterChange={onParameterChange}
          onResetParameters={onResetParameters}
          colors={colors}
          onColorChange={onColorChange}
          onResetColors={onResetColors}
          background={canvas.background}
          onBackgroundChange={(background) => onCanvasChange({ background })}
          seed={seed}
          onSeedChange={onSeedChange}
          onCopySeed={onCopySeed}
          onRegenerate={onRegenerate}
        />
      )}
      {workspace === 'particles' && (
        <ParticleControls
          generator={particleGenerator}
          parameters={particleParameters}
          onParameterChange={onParticleParameterChange}
          onResetParameters={onResetParticleParameters}
          colors={colors}
          onColorChange={onColorChange}
          onResetColors={onResetColors}
          background={canvas.background}
          onBackgroundChange={(background) => onCanvasChange({ background })}
          paused={particlePaused}
          onTogglePaused={onToggleParticlePaused}
          onRestart={onRestartParticles}
          onClearTrails={onClearParticleTrails}
          onRegenerate={onRegenerate}
          seed={seed}
          onSeedChange={onSeedChange}
          onCopySeed={onCopySeed}
          interactionMode={particleInteractionMode}
          onInteractionModeChange={onParticleInteractionModeChange}
          onEditStart={onParticleEditStart}
          onEditEnd={onParticleEditEnd}
        />
      )}
      {workspace === 'fractals' && (
        <FractalControls
          generator={fractalGenerator}
          parameters={fractalParameters}
          onParameterChange={onFractalParameterChange}
          onResetParameters={onResetFractalParameters}
          onResetView={onResetFractalView}
          onZoomChange={onFractalZoomChange}
          colors={colors}
          onColorChange={onColorChange}
          onResetColors={onResetColors}
          background={canvas.background}
          onBackgroundChange={(background) => onCanvasChange({ background })}
          seed={seed}
          onSeedChange={onSeedChange}
          onCopySeed={onCopySeed}
          onRegenerate={onRegenerate}
        />
      )}

      <section className="property-section">
        <div className="section-title-row">
          <h3>Canvas size</h3>
          <span className="property-hint">PX</span>
        </div>
        <div className="dimension-fields">
          <DimensionField
            key={`width-${canvas.width}`}
            label="Width"
            value={canvas.width}
            onCommit={(width) => onCanvasChange({ width })}
          />
          <span className="dimension-multiply">×</span>
          <DimensionField
            key={`height-${canvas.height}`}
            label="Height"
            value={canvas.height}
            onCommit={(height) => onCanvasChange({ height })}
          />
        </div>
        <div className="aspect-note">
          <span className="aspect-icon" />
          Aspect ratio {canvas.width / canvas.height === 1.5 ? '3:2' : `${(canvas.width / canvas.height).toFixed(2)}:1`}
        </div>
      </section>

      <section className="property-section">
        <div className="section-title-row">
          <h3>Zoom</h3>
          <span className="zoom-value">{Math.round(canvas.zoom * 100)}%</span>
        </div>
        <div className="zoom-control">
          <button
            className="small-icon-button"
            type="button"
            onClick={() => onZoomChange(canvas.zoom - 0.1)}
            disabled={canvas.zoom <= 0.25}
            aria-label="Zoom out"
          >
            <Icon name="minus" size={15} />
          </button>
          <input
            type="range"
            min="25"
            max="200"
            step="5"
            value={Math.round(canvas.zoom * 100)}
            onChange={(event) => onZoomChange(Number(event.target.value) / 100)}
            aria-label="Canvas zoom"
          />
          <button
            className="small-icon-button"
            type="button"
            onClick={() => onZoomChange(canvas.zoom + 0.1)}
            disabled={canvas.zoom >= 2}
            aria-label="Zoom in"
          >
            <Icon name="plus" size={15} />
          </button>
        </div>
      </section>

      {workspace === 'patterns' && (
        <div className="properties-panel__footer">
          <button className="reset-button" type="button" onClick={onResetCanvas}>
            <Icon name="reset" size={15} />
            Reset canvas
          </button>
          <p>Clears the canvas to its current background.</p>
        </div>
      )}
    </aside>
  )
}

export default PropertiesPanel

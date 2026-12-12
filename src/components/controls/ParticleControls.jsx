import { useState } from 'react'
import SchemaControlGroups from './SchemaControlGroups.jsx'
import PaletteEditor from './PaletteEditor.jsx'
import SeedControl from './SeedControl.jsx'

function ParticleControls({
  generator,
  parameters,
  onParameterChange,
  onResetParameters,
  colors,
  onColorChange,
  onResetColors,
  background,
  onBackgroundChange,
  paused,
  onTogglePaused,
  onRestart,
  onClearTrails,
  onRegenerate,
  seed,
  onSeedChange,
  onCopySeed,
  interactionMode,
  onInteractionModeChange,
  onEditStart,
  onEditEnd,
}) {
  const [interactionOpen, setInteractionOpen] = useState(true)

  return (
    <>
      <SchemaControlGroups
        generator={generator}
        parameters={parameters}
        onParameterChange={onParameterChange}
        onResetParameters={onResetParameters}
        onEditStart={onEditStart}
        onEditEnd={onEditEnd}
      />
      <section className="property-section particle-actions">
        <h3>Simulation</h3>
        <div className="particle-actions__buttons">
          <button type="button" className="regenerate-button" onClick={onTogglePaused}>
            {paused ? 'Resume animation' : 'Pause animation'}
          </button>
          <button type="button" className="text-button" onClick={onRestart}>
            Restart simulation
          </button>
          <button type="button" className="text-button" onClick={onRegenerate}>
            Regenerate positions
          </button>
          <button type="button" className="text-button" onClick={onClearTrails}>
            Clear trails
          </button>
        </div>
        {generator.mode !== 'orbit' && (
          <details
            className="generator-control-group"
            open={interactionOpen}
            onToggle={(event) => setInteractionOpen(event.currentTarget.open)}
          >
            <summary>
              <span>Pointer interaction</span>
              <small>LIVE</small>
            </summary>
            <div className="interaction-mode" role="group" aria-label="Pointer force mode">
              {[
                ['attract', 'Attract'],
                ['repel', 'Repel'],
                ['none', 'Off'],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={interactionMode === mode}
                  onClick={() => onInteractionModeChange(mode)}
                >
                  {label}
                </button>
              ))}
            </div>
            <p className="control-hint">
              Move the pointer to influence particles. Click to add a persistent force point.
            </p>
          </details>
        )}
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

export default ParticleControls

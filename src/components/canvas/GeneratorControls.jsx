import { useState } from 'react'
import Icon from '../ui/Icon.jsx'
import PaletteEditor from '../controls/PaletteEditor.jsx'
import ParameterControl from '../controls/ParameterControl.jsx'
import SeedControl from '../controls/SeedControl.jsx'

const GROUP_ORDER = ['Geometry', 'Structure', 'Appearance', 'Advanced']

function GeneratorControls({
  generator,
  parameters,
  onParameterChange,
  onResetParameters,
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
  const [openGroups, setOpenGroups] = useState({
    Geometry: true,
    Structure: false,
    Appearance: false,
    Advanced: false,
  })

  const visibleControls = generator.controls.filter((control) =>
    !control.visibleFor || control.visibleFor.includes(parameters.variant),
  )

  function setGroupOpen(group, isOpen) {
    setOpenGroups((current) => ({ ...current, [group]: isOpen }))
  }

  return (
    <>
      <section className="property-section generator-controls">
        <div className="section-title-row">
          <h3>Generator parameters</h3>
          <span className="generator-controls__tag">LIVE</span>
        </div>
        <div className="generator-controls__title">
          <span className="active-tool__icon"><Icon name={generator.icon} size={17} /></span>
          <span>
            <strong>{generator.name}</strong>
            <small>{generator.description}</small>
          </span>
        </div>
        <div className="generator-controls__actions">
          <button type="button" className="regenerate-button" onClick={onRegenerate}>
            <Icon name="sparkle" size={14} />
            Regenerate
          </button>
          <button type="button" className="text-button" onClick={onResetParameters}>
            Reset parameters
          </button>
        </div>

        {GROUP_ORDER.map((group) => {
          const controls = visibleControls.filter((control) => control.group === group)
          if (controls.length === 0) return null

          return (
            <details
              className="generator-control-group"
              key={group}
              open={openGroups[group]}
              onToggle={(event) => setGroupOpen(group, event.currentTarget.open)}
            >
              <summary>
                <span>{group}</span>
                <small>{controls.length}</small>
              </summary>
              <div className="generator-controls__fields">
                {controls.map((control) => (
                  <ParameterControl
                    key={control.key}
                    generatorId={generator.id}
                    control={control}
                    value={parameters[control.key]}
                    defaultValue={generator.defaults[control.key]}
                    onChange={onParameterChange}
                    onReset={onParameterChange}
                  />
                ))}
              </div>
            </details>
          )
        })}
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

export default GeneratorControls

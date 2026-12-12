import { useState } from 'react'
import Icon from '../ui/Icon.jsx'
import ParameterControl from './ParameterControl.jsx'

function SchemaControlGroups({
  generator,
  parameters,
  onParameterChange,
  onResetParameters,
  onEditStart,
  onEditEnd,
}) {
  const groups = [...new Set(generator.controls.map((control) => control.group || 'Geometry'))]
  const [openGroups, setOpenGroups] = useState({})

  function setGroupOpen(group, isOpen) {
    setOpenGroups((current) => ({ ...current, [group]: isOpen }))
  }

  return (
    <section className="property-section generator-controls schema-controls">
      <div className="section-title-row">
        <h3>{generator.name} controls</h3>
        <span className="generator-controls__tag">LIVE</span>
      </div>
      <div className="generator-controls__title">
        <span className="active-tool__icon"><Icon name={generator.icon} size={17} /></span>
        <span>
          <strong>{generator.name}</strong>
          <small>{generator.description}</small>
        </span>
      </div>
      <button className="text-button" type="button" onClick={onResetParameters}>
        Reset parameters
      </button>

      {groups.map((group, index) => {
        const controls = generator.controls.filter((control) => control.group === group)
        const open = Object.prototype.hasOwnProperty.call(openGroups, group)
          ? openGroups[group]
          : index === 0

        return (
          <details
            className="generator-control-group"
            key={group}
            open={open}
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
                  onEditStart={onEditStart}
                  onEditEnd={onEditEnd}
                />
              ))}
            </div>
          </details>
        )
      })}
    </section>
  )
}

export default SchemaControlGroups

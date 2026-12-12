import Icon from '../ui/Icon.jsx'

function formatValue(value, unit) {
  const formatted = Number.isInteger(value) ? String(value) : Number(value).toFixed(2)
  return unit ? `${formatted}${unit}` : formatted
}

function ParameterControl({
  generatorId,
  control,
  value,
  onChange,
  onReset,
  onEditStart,
  onEditEnd,
  defaultValue,
}) {
  const id = `parameter-${generatorId}-${control.key}`
  const numeric = control.type === 'range' || control.type === 'number'

  return (
    <div
      className="generator-control"
      title={control.description || undefined}
    >
      <div className="generator-control__heading">
        <label htmlFor={id}>{control.label}</label>
        <div className="generator-control__tools">
          {numeric && <output htmlFor={id}>{formatValue(value, control.unit)}</output>}
          <button
            className="parameter-reset"
            type="button"
            onClick={() => {
              onReset(control.key, defaultValue)
              onEditEnd?.(true)
            }}
            aria-label={`Reset ${control.label}`}
            title={`Restore ${control.label} default`}
          >
            <Icon name="reset" size={12} />
          </button>
        </div>
      </div>

      {control.type === 'select' && (
        <select
          id={id}
          value={value}
          onInput={(event) => {
            onChange(control.key, event.target.value)
            onEditEnd?.(true)
          }}
          aria-label={control.label}
        >
          {control.options.map(([optionValue, label]) => (
            <option key={optionValue} value={optionValue}>{label}</option>
          ))}
        </select>
      )}

      {control.type === 'segmented' && (
        <div className="segmented-control" role="group" aria-label={control.label}>
          {control.options.map(([optionValue, label]) => (
            <button
              key={optionValue}
              type="button"
              onClick={() => {
                onChange(control.key, optionValue)
                onEditEnd?.(true)
              }}
              aria-pressed={value === optionValue}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      {numeric && (
        <div className="numeric-control">
          {control.type === 'range' && (
            <input
              id={id}
              type="range"
              min={control.min}
              max={control.max}
              step={control.step}
              value={value}
              onChange={(event) => onChange(control.key, Number(event.target.value))}
              onPointerDown={() => onEditStart?.()}
              onPointerUp={() => onEditEnd?.(false)}
              onPointerCancel={() => onEditEnd?.(false)}
              onKeyDown={() => onEditStart?.()}
              onKeyUp={() => onEditEnd?.(false)}
              onBlur={() => onEditEnd?.(false)}
              aria-label={control.label}
            />
          )}
          <input
            className="numeric-control__input"
            type="number"
            min={control.min}
            max={control.max}
            step={control.step}
            value={value}
            onFocus={() => onEditStart?.()}
            onInput={(event) => {
              const nextValue = Number(event.target.value)
              if (Number.isFinite(nextValue)) {
                onChange(control.key, Math.min(control.max, Math.max(control.min, nextValue)))
              }
            }}
            onBlur={() => onEditEnd?.(true)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur()
            }}
            aria-label={`${control.label} numeric value`}
            title={control.description || undefined}
          />
        </div>
      )}

      {control.type === 'toggle' && (
        <button
          className={`toggle-control${value ? ' is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={Boolean(value)}
          aria-label={control.label}
          onClick={() => {
            onChange(control.key, !value)
            onEditEnd?.(true)
          }}
        >
          <span />
        </button>
      )}

      {control.type === 'color' && (
        <input
          id={id}
          type="color"
          value={value}
          onInput={(event) => {
            onChange(control.key, event.target.value)
            onEditEnd?.(true)
          }}
          aria-label={control.label}
        />
      )}
    </div>
  )
}

export default ParameterControl

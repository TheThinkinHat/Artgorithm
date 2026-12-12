import { useState } from 'react'
import { MAX_PALETTE_COLORS, MIN_PALETTE_COLORS, PALETTE_PRESETS, interpolateColor } from '../../utils/palette.js'

const COLOR_MODES = [
  ['single', 'Single'],
  ['multi', 'Multi-color'],
  ['gradient', 'Gradient'],
]

const DISTRIBUTIONS = [
  ['sequential', 'Sequential'],
  ['angular', 'Angular'],
  ['radial', 'Radial'],
  ['layer', 'By layer'],
]

function ColorRange({ label, value, min, max, step, onChange, unit = '' }) {
  const inputId = `palette-${label.toLowerCase().replaceAll(' ', '-')}`
  const formatted = unit === '%'
    ? `${Math.round(value * 100)}%`
    : `${Number(value).toFixed(2)}${unit}`

  function updateValue(nextValue) {
    const clampedValue = Math.min(max, Math.max(min, nextValue))
    const snappedValue = min + Math.round((clampedValue - min) / step) * step
    onChange(Number(snappedValue.toFixed(5)))
  }

  return (
    <label className="palette-range" htmlFor={inputId}>
      <span className="palette-range__heading">
        <span>{label}</span>
        <output htmlFor={inputId}>{formatted}</output>
      </span>
      <span className="palette-range__inputs">
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => updateValue(Number(event.target.value))}
          aria-label={label}
        />
        <input
          type="number"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => {
            const nextValue = Number(event.target.value)
            if (Number.isFinite(nextValue)) {
              updateValue(nextValue)
            }
          }}
          aria-label={`${label} numeric value`}
        />
      </span>
    </label>
  )
}

function PaletteEditor({
  colors,
  onColorChange,
  background,
  onBackgroundChange,
  onResetColors,
}) {
  const [isOpen, setIsOpen] = useState(true)
  const palette = colors.palette
  const categories = [...new Set(PALETTE_PRESETS.map((preset) => preset.category))]

  function updatePalette(patch) {
    onColorChange(patch)
  }

  function updateStop(index, color) {
    const nextPalette = palette.slice()
    nextPalette[index] = color
    updatePalette({ palette: nextPalette, palettePreset: 'custom' })
  }

  function moveStop(index, offset) {
    const targetIndex = index + offset
    if (targetIndex < 0 || targetIndex >= palette.length) return
    const nextPalette = palette.slice()
    ;[nextPalette[index], nextPalette[targetIndex]] = [nextPalette[targetIndex], nextPalette[index]]
    updatePalette({ palette: nextPalette, palettePreset: 'custom' })
  }

  function removeStop(index) {
    if (palette.length <= MIN_PALETTE_COLORS) return
    updatePalette({
      palette: palette.filter((_, stopIndex) => stopIndex !== index),
      palettePreset: 'custom',
    })
  }

  function addStop() {
    if (palette.length >= MAX_PALETTE_COLORS) return
    const nextColor = interpolateColor(palette[palette.length - 1], palette[0], 0.5)
    updatePalette({
      palette: [...palette, nextColor],
      palettePreset: 'custom',
    })
  }

  function applyPreset(presetId) {
    const preset = PALETTE_PRESETS.find(({ id }) => id === presetId)
    if (!preset) return
    updatePalette({
      palette: preset.colors.slice(),
      palettePreset: preset.id,
    })
  }

  return (
    <details
      className="property-section palette-editor"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="section-title-row palette-editor__summary">
        <span>
          <strong>Palette & color</strong>
          <small>Editable color stops and mapping</small>
        </span>
        <span className="property-hint">PHASE 3</span>
      </summary>
      <div className="palette-editor__body">
        <div className="palette-editor__mode" role="group" aria-label="Color mode">
          {COLOR_MODES.map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => updatePalette({ mode })}
              aria-pressed={colors.mode === mode}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="generator-control">
          <span className="generator-control__heading"><span>Built-in palettes</span></span>
          <select
            value={PALETTE_PRESETS.some(({ id }) => id === colors.palettePreset)
              ? colors.palettePreset
              : 'custom'}
            onChange={(event) => applyPreset(event.target.value)}
            aria-label="Built-in color palette"
          >
            <option value="custom">Custom palette</option>
            {categories.map((category) => (
              <optgroup key={category} label={category}>
                {PALETTE_PRESETS
                  .filter((preset) => preset.category === category)
                  .map((preset) => (
                    <option key={preset.id} value={preset.id}>{preset.name}</option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>

        <div className="palette-stops">
          <div className="palette-stops__heading">
            <span>Color stops</span>
            <button
              className="text-button"
              type="button"
              onClick={addStop}
              disabled={palette.length >= MAX_PALETTE_COLORS}
              aria-label="Add palette color"
            >
              + Add color
            </button>
          </div>
          {palette.map((color, index) => (
            <div className="palette-stop" key={`${index}-${color}`}>
              <span className="palette-stop__index">{String(index + 1).padStart(2, '0')}</span>
              <input
                type="color"
                value={color}
                onChange={(event) => updateStop(index, event.target.value)}
                aria-label={`Palette stop ${index + 1}`}
              />
              <code>{color.toUpperCase()}</code>
              <div className="palette-stop__actions">
                <button
                  type="button"
                  onClick={() => moveStop(index, -1)}
                  disabled={index === 0}
                  aria-label={`Move palette stop ${index + 1} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveStop(index, 1)}
                  disabled={index === palette.length - 1}
                  aria-label={`Move palette stop ${index + 1} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  onClick={() => removeStop(index)}
                  disabled={palette.length <= MIN_PALETTE_COLORS}
                  aria-label={`Remove palette stop ${index + 1}`}
                >
                  ×
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pattern-color-pair">
          <label className="pattern-color">
            <span>Line color</span>
            <input
              type="color"
              value={colors.lineColor}
              onChange={(event) => updatePalette({ lineColor: event.target.value })}
              aria-label="Pattern line color"
            />
          </label>
          <label className="pattern-color">
            <span>Fill color</span>
            <input
              type="color"
              value={colors.fillColor}
              onChange={(event) => updatePalette({ fillColor: event.target.value })}
              aria-label="Pattern fill color"
            />
          </label>
        </div>

        <label className="pattern-color palette-background">
          <span>Canvas background</span>
          <input
            type="color"
            value={background}
            onChange={(event) => onBackgroundChange(event.target.value)}
            aria-label="Canvas background color"
          />
        </label>

        <label className="generator-control">
          <span className="generator-control__heading"><span>Color distribution</span></span>
          <select
            value={colors.distribution}
            onChange={(event) => updatePalette({ distribution: event.target.value })}
            aria-label="Color distribution"
          >
            {DISTRIBUTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>

        <label className="generator-control">
          <span className="generator-control__heading"><span>Interpolation</span></span>
          <select
            value={colors.interpolation}
            onChange={(event) => updatePalette({ interpolation: event.target.value })}
            aria-label="Color interpolation"
          >
            <option value="smooth">Smooth</option>
            <option value="stepped">Stepped</option>
          </select>
        </label>

        <ColorRange
          label="Palette direction"
          value={colors.direction}
          min={0}
          max={360}
          step={1}
          unit="°"
          onChange={(direction) => updatePalette({ direction })}
        />
        <ColorRange
          label="Palette offset"
          value={colors.offset}
          min={0}
          max={1}
          step={0.01}
          onChange={(offset) => updatePalette({ offset })}
        />
        <ColorRange
          label="Opacity"
          value={colors.opacity}
          min={0}
          max={1}
          step={0.01}
          unit="%"
          onChange={(opacity) => updatePalette({ opacity })}
        />
        <ColorRange
          label="Opacity variation"
          value={colors.opacityVariation}
          min={0}
          max={1}
          step={0.05}
          unit="%"
          onChange={(opacityVariation) => updatePalette({ opacityVariation })}
        />

        <button
          className={`toggle-control-row${colors.reverse ? ' is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={colors.reverse}
          aria-label="Reverse palette order"
          onClick={() => updatePalette({ reverse: !colors.reverse })}
        >
          <span>Reverse palette order</span>
          <span className="toggle-control"><span /></span>
        </button>

        <button className="reset-button palette-reset" type="button" onClick={onResetColors}>
          Reset colors
        </button>
      </div>
    </details>
  )
}

export default PaletteEditor

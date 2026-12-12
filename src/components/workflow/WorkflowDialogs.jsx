import { useEffect, useRef, useState } from 'react'
import Icon from '../ui/Icon.jsx'
import { getParameterGroups } from '../../utils/randomize.js'
import {
  MAX_EXPORT_DIMENSION,
  MAX_EXPORT_PIXELS,
  MIN_EXPORT_DIMENSION,
  validateExportDimensions,
} from '../../utils/exportArtwork.js'

function Modal({ title, onClose, children, className = '' }) {
  const modalRef = useRef(null)
  const closeRef = useRef(onClose)
  const previousFocusRef = useRef(document.activeElement)

  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const previousFocus = previousFocusRef.current
    const modal = modalRef.current
    const focusableSelector = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [href], [tabindex]:not([tabindex="-1"])'
    const focusable = modal?.querySelectorAll(focusableSelector)
    const initialFocus = modal?.querySelector(
      '[autofocus], .workflow-modal__body input:not(:disabled), .workflow-modal__body select:not(:disabled)',
    ) || focusable?.[0]
    initialFocus?.focus()

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        event.preventDefault()
        closeRef.current()
        return
      }
      if (event.key !== 'Tab' || !modal) return

      const currentFocusable = modal.querySelectorAll(focusableSelector)
      if (currentFocusable.length === 0) {
        event.preventDefault()
        modal.focus()
        return
      }
      const first = currentFocusable[0]
      const last = currentFocusable[currentFocusable.length - 1]
      if (event.shiftKey && (document.activeElement === first || !modal.contains(document.activeElement))) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && (document.activeElement === last || !modal.contains(document.activeElement))) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus()
      }
    }
  }, [])

  return (
    <div
      className="workflow-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className={`workflow-modal ${className}`}
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="workflow-modal-title"
      >
        <header className="workflow-modal__header">
          <div>
            <span className="eyebrow">CREATIVE WORKFLOW</span>
            <h2 id="workflow-modal-title">{title}</h2>
          </div>
          <button
            type="button"
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}

export function SavePresetDialog({ defaultName, onClose, onSave }) {
  const [name, setName] = useState(defaultName)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) {
      setError('Enter a name for this preset.')
      return
    }
    setSaving(true)
    setError('')
    try {
      if (!await onSave(trimmed)) {
        setError('The preset could not be saved. Check local storage availability.')
        return
      }
      onClose()
    } catch (saveError) {
      setError(saveError.message || 'The preset could not be saved.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title="Save preset" onClose={saving ? () => {} : onClose}>
      <form className="workflow-modal__body" onSubmit={submit}>
        <label className="workflow-field">
          <span>Preset name</span>
          <input
            autoFocus
            disabled={saving}
            maxLength="80"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-label="Preset name"
          />
        </label>
        <p className="workflow-help">The seed, generator settings, palette, canvas, and a rendered thumbnail will be saved locally.</p>
        {error && <p className="workflow-error" role="alert">{error}</p>}
        <div className="workflow-modal__actions">
          <button className="workflow-button workflow-button--secondary" type="button" onClick={onClose} disabled={saving}>Cancel</button>
          <button className="workflow-button workflow-button--primary" type="submit" disabled={saving}>
            <Icon name="plus" size={14} />
            {saving ? 'Rendering preview…' : 'Save preset'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function RandomizeDialog({ state, onClose, onApply }) {
  const groups = getParameterGroups(state)
  const [mode, setMode] = useState('full')
  const [categories, setCategories] = useState(['seed', 'palette', ...groups])
  const choices = [
    ['generator', 'Generator'],
    ['seed', 'Seed'],
    ['palette', 'Palette & colors'],
    ...groups.map((group) => [group, `${group} parameters`]),
  ]

  function toggleCategory(category) {
    setCategories((current) => current.includes(category)
      ? current.filter((value) => value !== category)
      : [...current, category])
  }

  return (
    <Modal title="Randomize artwork" onClose={onClose}>
      <div className="workflow-modal__body">
        <p className="workflow-help">Choose how much of the current composition to change.</p>
        <div className="workflow-choice-list" role="radiogroup" aria-label="Randomization mode">
          <label className="workflow-choice">
            <input type="radio" name="randomization-mode" value="full" checked={mode === 'full'} onChange={() => setMode('full')} />
            <span><strong>Full randomization</strong><small>Choose a generator, new seed, parameters, and palette.</small></span>
          </label>
          <label className="workflow-choice">
            <input type="radio" name="randomization-mode" value="controlled" checked={mode === 'controlled'} onChange={() => setMode('controlled')} />
            <span><strong>Controlled randomization</strong><small>Keep everything except the categories you select.</small></span>
          </label>
        </div>
        {mode === 'controlled' && (
          <fieldset className="workflow-checks">
            <legend>Randomize</legend>
            {choices.map(([value, label]) => (
              <label key={value} className="workflow-check">
                <input
                  type="checkbox"
                  checked={categories.includes(value)}
                  onChange={() => toggleCategory(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="workflow-modal__actions">
          <button className="workflow-button workflow-button--secondary" type="button" onClick={onClose}>Cancel</button>
          <button
            className="workflow-button workflow-button--primary"
            type="button"
            disabled={mode === 'controlled' && categories.length === 0}
            onClick={() => onApply({ mode, categories })}
          >
            <Icon name="random" size={14} />
            Randomize
          </button>
        </div>
      </div>
    </Modal>
  )
}

const EXPORT_PRESETS = [
  ['canvas', 'Canvas size'],
  ['1920x1080', '1920 × 1080'],
  ['2560x1440', '2560 × 1440'],
  ['3840x2160', '3840 × 2160'],
  ['custom', 'Custom dimensions'],
]

export function ExportDialog({ configuration, onClose, onExport }) {
  const [filename, setFilename] = useState(`generative-art-${configuration.generatorId}-${configuration.seed}`)
  const [preset, setPreset] = useState('canvas')
  const [customWidth, setCustomWidth] = useState(String(configuration.canvas.width))
  const [customHeight, setCustomHeight] = useState(String(configuration.canvas.height))
  const [transparent, setTransparent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')

  const presetDimensions = {
    canvas: [configuration.canvas.width, configuration.canvas.height],
    '1920x1080': [1920, 1080],
    '2560x1440': [2560, 1440],
    '3840x2160': [3840, 2160],
    custom: [Number(customWidth), Number(customHeight)],
  }
  const [width, height] = presetDimensions[preset]
  let dimensionsError = ''
  try {
    validateExportDimensions(width, height)
  } catch (validationError) {
    dimensionsError = validationError.message
  }

  async function submit(event) {
    event.preventDefault()
    if (dimensionsError) {
      setError(dimensionsError)
      return
    }
    setBusy(true)
    setError('')
    setProgress(0)
    try {
      await onExport({
        filename,
        width,
        height,
        transparent,
        onProgress: (nextProgress) => setProgress(nextProgress),
      })
      onClose()
    } catch (exportError) {
      setError(exportError.message || 'The PNG could not be exported.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Export PNG" onClose={busy ? () => {} : onClose} className="workflow-modal--export">
      <form className="workflow-modal__body" onSubmit={submit}>
        <label className="workflow-field">
          <span>Filename</span>
          <input value={filename} maxLength="100" onChange={(event) => setFilename(event.target.value)} aria-label="Export filename" />
        </label>
        <label className="workflow-field">
          <span>Output dimensions</span>
          <select value={preset} onChange={(event) => setPreset(event.target.value)} aria-label="Export dimensions preset">
            {EXPORT_PRESETS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        {preset === 'custom' && (
          <div className="workflow-dimensions">
            <label className="workflow-field">
              <span>Width (px)</span>
              <input
                type="number"
                min={MIN_EXPORT_DIMENSION}
                max={MAX_EXPORT_DIMENSION}
                value={customWidth}
                onChange={(event) => setCustomWidth(event.target.value)}
              />
            </label>
            <span>×</span>
            <label className="workflow-field">
              <span>Height (px)</span>
              <input
                type="number"
                min={MIN_EXPORT_DIMENSION}
                max={MAX_EXPORT_DIMENSION}
                value={customHeight}
                onChange={(event) => setCustomHeight(event.target.value)}
              />
            </label>
          </div>
        )}
        <label className="workflow-check workflow-check--wide">
          <input type="checkbox" checked={transparent} onChange={(event) => setTransparent(event.target.checked)} />
          <span><strong>Transparent background</strong><small>Export without the canvas background color.</small></span>
        </label>
        <p className="workflow-help">PNG · {width || 0} × {height || 0} px · maximum {MAX_EXPORT_PIXELS.toLocaleString()} pixels. Artwork is rendered independently at the selected resolution.</p>
        {dimensionsError && <p className="workflow-error" role="alert">{dimensionsError}</p>}
        {error && <p className="workflow-error" role="alert">{error}</p>}
        {busy && (
          <div className="workflow-progress" role="status" aria-live="polite">
            <span>Rendering PNG… {Math.round(progress * 100)}%</span>
            <progress max="1" value={progress} />
          </div>
        )}
        <div className="workflow-modal__actions">
          <button className="workflow-button workflow-button--secondary" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className="workflow-button workflow-button--primary" type="submit" disabled={busy || Boolean(dimensionsError)}>
            <Icon name="export" size={14} />
            {busy ? 'Rendering…' : 'Export PNG'}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function RenamePresetDialog({ preset, onClose, onRename }) {
  const [name, setName] = useState(preset.name)

  function submit(event) {
    event.preventDefault()
    if (name.trim()) {
      onRename(preset.id, name.trim())
      onClose()
    }
  }

  return (
    <Modal title="Rename preset" onClose={onClose}>
      <form className="workflow-modal__body" onSubmit={submit}>
        <label className="workflow-field">
          <span>Preset name</span>
          <input autoFocus maxLength="80" value={name} onChange={(event) => setName(event.target.value)} aria-label="New preset name" />
        </label>
        <div className="workflow-modal__actions">
          <button className="workflow-button workflow-button--secondary" type="button" onClick={onClose}>Cancel</button>
          <button className="workflow-button workflow-button--primary" type="submit">Rename</button>
        </div>
      </form>
    </Modal>
  )
}

export function ConfirmDeleteDialog({ preset, onClose, onConfirm }) {
  return (
    <Modal title="Delete preset?" onClose={onClose}>
      <div className="workflow-modal__body">
        <p className="workflow-help">“{preset.name}” will be removed from this browser. This cannot be undone.</p>
        <div className="workflow-modal__actions">
          <button className="workflow-button workflow-button--secondary" type="button" onClick={onClose}>Keep preset</button>
          <button className="workflow-button workflow-button--danger" type="button" onClick={() => onConfirm(preset.id)}>Delete preset</button>
        </div>
      </div>
    </Modal>
  )
}

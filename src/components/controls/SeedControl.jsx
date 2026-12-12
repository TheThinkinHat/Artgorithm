import { useState } from 'react'
import Icon from '../ui/Icon.jsx'

function SeedControl({ seed, onSeedChange, onCopySeed }) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <details
      className="property-section seed-control generator-control-group"
      data-tour="seed-control"
      open={isOpen}
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary>
        <span>Reproducibility</span>
        <small>Seeded</small>
      </summary>
      <label className="seed-control__field">
        <span>Seed value</span>
        <span className="seed-control__inputs">
          <input
            type="text"
            maxLength="64"
            value={String(seed)}
            onChange={(event) => onSeedChange(event.target.value)}
            aria-label="Random seed"
          />
          <button
            type="button"
            className="small-icon-button"
            onClick={onCopySeed}
            aria-label="Copy seed"
            title="Copy seed"
          >
            <Icon name="copy" size={14} />
          </button>
        </span>
      </label>
      <p className="control-hint">Numbers and text seeds reproduce the same generated artwork.</p>
    </details>
  )
}

export default SeedControl

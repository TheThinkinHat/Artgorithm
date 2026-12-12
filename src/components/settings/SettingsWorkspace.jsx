import Icon from '../ui/Icon.jsx'
import { QUALITY_MODES } from '../../utils/renderQuality.js'

function SettingsWorkspace({
  theme,
  onThemeChange,
  quality,
  onQualityChange,
  reducedMotion,
  onReducedMotionChange,
  onResetPreferences,
}) {
  return (
    <section className="settings-workspace" aria-labelledby="settings-title">
      <div className="settings-workspace__heading">
        <span className="eyebrow">PREFERENCES</span>
        <h1 id="settings-title">Settings</h1>
        <p>Make the workspace feel like yours.</p>
      </div>

      <div className="settings-card">
        <div className="settings-card__heading">
          <span className="settings-card__icon"><Icon name="sparkle" size={18} /></span>
          <span>
            <h2>Appearance</h2>
            <p>Choose the workspace color scheme.</p>
          </span>
        </div>
        <div className="theme-options" role="group" aria-label="Color scheme">
          {['dark', 'light'].map((option) => (
            <button
              key={option}
              className={`theme-option${theme === option ? ' is-selected' : ''}`}
              type="button"
              onClick={() => onThemeChange(option)}
              aria-pressed={theme === option}
            >
              <span className={`theme-option__preview theme-option__preview--${option}`}>
                <span />
                <span />
              </span>
              <span>{option[0].toUpperCase() + option.slice(1)}</span>
              {theme === option && <Icon name="check" size={15} />}
            </button>
          ))}
        </div>
      </div>

      <div className="settings-card">
        <div>
          <h2>Rendering quality</h2>
          <p>Quality changes particle density, fractal sample budgets, and canvas pixel density.</p>
        </div>
        <div className="quality-options" role="group" aria-label="Rendering quality">
          {QUALITY_MODES.map((mode) => (
            <button
              key={mode.id}
              type="button"
              className={`quality-option${quality === mode.id ? ' is-selected' : ''}`}
              onClick={() => onQualityChange(mode.id)}
              aria-pressed={quality === mode.id}
              aria-describedby={`quality-description-${mode.id}`}
            >
              <strong>{mode.name}</strong>
              <span id={`quality-description-${mode.id}`}>{mode.description}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="settings-card settings-card--motion">
        <div>
          <h2>Reduced motion</h2>
          <p>Lower animation frame rates. System accessibility preferences are always respected.</p>
        </div>
        <button
          className={`toggle-control${reducedMotion ? ' is-on' : ''}`}
          type="button"
          role="switch"
          aria-checked={reducedMotion}
          aria-label="Reduce motion"
          onClick={() => onReducedMotionChange(!reducedMotion)}
        >
          <span />
        </button>
      </div>

      <div className="settings-card settings-card--storage">
        <div>
          <h2>Local workspace</h2>
          <p>Canvas, generator, palette, quality, and appearance settings are saved in this browser.</p>
        </div>
        <button className="reset-preferences-button" type="button" onClick={onResetPreferences}>
          Restore defaults
        </button>
      </div>

      <div className="settings-workspace__note">
        <span className="settings-workspace__note-dot" />
        <span>Artgorithm <span>·</span> Foundation 01</span>
      </div>
    </section>
  )
}

export default SettingsWorkspace

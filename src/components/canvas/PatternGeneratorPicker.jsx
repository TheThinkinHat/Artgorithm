import { PATTERN_GENERATORS } from '../../generators/patterns/index.js'
import Icon from '../ui/Icon.jsx'

function PatternGeneratorPicker({ activeGenerator, onSelect }) {
  return (
    <nav className="generator-picker" aria-label="Pattern generators">
      {PATTERN_GENERATORS.map((generator) => (
        <button
          key={generator.id}
          className={`generator-card${activeGenerator === generator.id ? ' is-active' : ''}`}
          type="button"
          onClick={() => onSelect(generator.id)}
          aria-pressed={activeGenerator === generator.id}
          title={generator.description}
        >
          <span className="generator-card__icon">
            <Icon name={generator.icon} size={17} />
          </span>
          <span className="generator-card__copy">
            <strong>{generator.name}</strong>
            <small>{generator.description}</small>
          </span>
        </button>
      ))}
    </nav>
  )
}

export default PatternGeneratorPicker

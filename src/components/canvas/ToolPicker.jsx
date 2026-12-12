import Icon from '../ui/Icon.jsx'

function ToolPicker({ items, activeId, onSelect, label, columns = 4 }) {
  return (
    <nav
      className={`generator-picker tool-picker${columns === 3 ? ' tool-picker--three' : ''}`}
      aria-label={label}
    >
      {items.map((item) => (
        <button
          key={item.id}
          className={`generator-card${activeId === item.id ? ' is-active' : ''}`}
          type="button"
          onClick={() => onSelect(item.id)}
          aria-pressed={activeId === item.id}
          title={item.description}
        >
          <span className="generator-card__icon">
            <Icon name={item.icon} size={17} />
          </span>
          <span className="generator-card__copy">
            <strong>{item.name}</strong>
            <small>{item.description}</small>
          </span>
        </button>
      ))}
    </nav>
  )
}

export default ToolPicker

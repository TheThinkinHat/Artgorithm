import Icon from '../ui/Icon.jsx'

const WORKSPACES = [
  { id: 'home', label: 'Home' },
  { id: 'patterns', label: 'Patterns' },
  { id: 'particles', label: 'Particles' },
  { id: 'fractals', label: 'Fractals' },
  { id: 'presets', label: 'Presets' },
]

function Sidebar({ activeWorkspace, onSelect }) {
  return (
    <nav className="sidebar" aria-label="Creative workspaces" data-tour="sidebar">
      <div className="sidebar__section-label">CREATE</div>
      <div className="sidebar__items">
        {WORKSPACES.map(({ id, label }) => (
          <button
            key={id}
            className={`sidebar__item${activeWorkspace === id ? ' is-active' : ''}`}
            type="button"
            onClick={() => onSelect(id)}
            aria-current={activeWorkspace === id ? 'page' : undefined}
            title={label}
          >
            <Icon name={id} size={19} />
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="sidebar__bottom">
        <div className="sidebar__section-label">PREFERENCES</div>
        <button
          className={`sidebar__item${activeWorkspace === 'settings' ? ' is-active' : ''}`}
          type="button"
          onClick={() => onSelect('settings')}
          aria-current={activeWorkspace === 'settings' ? 'page' : undefined}
          title="Settings"
        >
          <Icon name="settings" size={19} />
          <span>Settings</span>
        </button>
        <div className="sidebar__version">FOUNDATION <span>01</span></div>
      </div>
    </nav>
  )
}

export default Sidebar

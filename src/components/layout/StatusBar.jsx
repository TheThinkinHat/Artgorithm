import Icon from '../ui/Icon.jsx'

function StatusBar({ width, height, zoom, renderStatus, canvasError }) {
  return (
    <footer className="statusbar" aria-live="polite">
      <div className="statusbar__group">
        <span className={`status-indicator${canvasError ? ' is-error' : ''}`} aria-hidden="true" />
        <span>{canvasError || 'Workspace ready'}</span>
      </div>
      <div className="statusbar__group statusbar__center">
        <Icon name="patterns" size={13} />
        <span>{width} × {height}</span>
        <span className="statusbar__divider" />
        <span>{renderStatus}</span>
      </div>
      <div className="statusbar__group statusbar__zoom">
        <span>{Math.round(zoom * 100)}%</span>
      </div>
    </footer>
  )
}

export default StatusBar

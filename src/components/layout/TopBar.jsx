import Icon from '../ui/Icon.jsx'

function TopBar({
  onOpenSettings,
  onRandomize,
  onExport,
  onSavePreset,
  onOpenGuide,
  canManageArtwork,
  onGoHome,
  hideUi,
  onToggleHideUi,
}) {
  return (
    <header className="topbar">
      <button
        className="brand"
        type="button"
        onClick={onGoHome}
        aria-label="Go to landing page"
      >
        <span className="brand__mark"><Icon name="patterns" size={19} /></span>
        <span className="brand__name">Artgorithm</span>
      </button>
      <div className="topbar__document" aria-label="Current document">
        <span className="document-dot" />
        <span>Untitled study</span>
        <span className="topbar__separator">/</span>
        <span className="topbar__document-type">Canvas</span>
      </div>
      <div className="topbar__actions" data-tour="workflow-actions">
        <div className="history-actions" aria-label="History">
          <button className="icon-button" type="button" disabled title="Undo is not available yet" aria-label="Undo">
            <Icon name="undo" />
          </button>
          <button className="icon-button" type="button" disabled title="Redo is not available yet" aria-label="Redo">
            <Icon name="redo" />
          </button>
        </div>
        <span className="topbar__divider" />
        <button
          className="action-button action-button--secondary"
          type="button"
          onClick={onRandomize}
          disabled={!canManageArtwork}
          title={canManageArtwork ? 'Randomize artwork' : 'Open an artwork workspace to randomize'}
        >
          <Icon name="random" size={16} />
          <span>Randomize</span>
        </button>
        <button
          className="action-button action-button--secondary"
          type="button"
          onClick={onSavePreset}
          disabled={!canManageArtwork}
          title="Save current artwork as a preset"
        >
          <Icon name="plus" size={16} />
          <span>Save preset</span>
        </button>
        <button
          className="action-button action-button--primary"
          type="button"
          onClick={onExport}
          disabled={!canManageArtwork}
          title={canManageArtwork ? 'Export artwork as PNG' : 'Open an artwork workspace to export'}
        >
          <Icon name="export" size={16} />
          <span>Export</span>
        </button>
        <button
          className="icon-button"
          type="button"
          onClick={onOpenGuide}
          title="Open introductory guide"
          aria-label="Open introductory guide"
        >
          <Icon name="help" />
        </button>
        <button
          className="icon-button topbar__settings"
          type="button"
          onClick={onOpenSettings}
          title="Workspace settings"
          aria-label="Open workspace settings"
        >
          <Icon name="settings" />
        </button>
        {hideUi && (
          <button
            className="icon-button"
            type="button"
            onClick={onToggleHideUi}
            title="Exit Hide UI"
            aria-label="Exit Hide UI"
          >
            <Icon name="focus" />
          </button>
        )}
      </div>
    </header>
  )
}

export default TopBar

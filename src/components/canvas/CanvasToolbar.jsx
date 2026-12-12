import Icon from '../ui/Icon.jsx'

function CanvasToolbar({
  title = 'Patterns',
  width,
  height,
  zoom,
  onZoomChange,
  onFit,
  onToggleHideUi,
}) {
  return (
    <div className="canvas-toolbar">
      <div className="canvas-toolbar__title">
        <span className="canvas-toolbar__eyebrow">WORKSPACE</span>
        <h1>{title}</h1>
      </div>
      <div className="canvas-toolbar__actions">
        <span className="canvas-toolbar__dimensions">{width} × {height}</span>
        <span className="canvas-toolbar__divider" />
        <button
          className="small-icon-button"
          type="button"
          onClick={() => onZoomChange(zoom - 0.1)}
          disabled={zoom <= 0.25}
          aria-label="Zoom out"
        >
          <Icon name="minus" size={15} />
        </button>
        <span className="canvas-toolbar__zoom">{Math.round(zoom * 100)}%</span>
        <button
          className="small-icon-button"
          type="button"
          onClick={() => onZoomChange(zoom + 0.1)}
          disabled={zoom >= 2}
          aria-label="Zoom in"
        >
          <Icon name="plus" size={15} />
        </button>
        <button
          className="small-icon-button canvas-toolbar__fit"
          type="button"
          onClick={onFit}
          disabled={zoom === 1}
          aria-label="Fit canvas to workspace"
          title="Fit canvas to workspace"
        >
          <Icon name="reset" size={14} />
        </button>
        <button
          className="small-icon-button"
          type="button"
          onClick={onToggleHideUi}
          aria-label="Hide interface"
          title="Hide interface"
        >
          <Icon name="focus" size={15} />
        </button>
      </div>
    </div>
  )
}

export default CanvasToolbar

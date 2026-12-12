import CanvasToolbar from './CanvasToolbar.jsx'
import FractalCanvas from './FractalCanvas.jsx'
import ToolPicker from './ToolPicker.jsx'

function FractalWorkspace({
  canvas,
  onCanvasZoomChange,
  onToggleHideUi,
  generator,
  onSelectGenerator,
  parameters,
  colors,
  seed,
  quality,
  onPan,
  onStatusChange,
  onError,
}) {
  return (
    <>
      <CanvasToolbar
        title="Fractals"
        width={canvas.width}
        height={canvas.height}
        zoom={canvas.zoom}
        onZoomChange={onCanvasZoomChange}
        onFit={() => onCanvasZoomChange(1)}
        onToggleHideUi={onToggleHideUi}
      />
      <ToolPicker
        items={generator.items}
        activeId={generator.activeId}
        onSelect={onSelectGenerator}
        label="Fractal generators"
      />
      <FractalCanvas
        width={canvas.width}
        height={canvas.height}
        background={canvas.background}
        zoom={canvas.zoom}
        generator={generator.selected}
        parameters={parameters}
        colors={colors}
        seed={seed}
        quality={quality}
        onPan={onPan}
        onStatusChange={onStatusChange}
        onError={onError}
      />
    </>
  )
}

export default FractalWorkspace

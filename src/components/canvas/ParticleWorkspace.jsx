import CanvasToolbar from './CanvasToolbar.jsx'
import ParticleCanvas from './ParticleCanvas.jsx'
import ToolPicker from './ToolPicker.jsx'

function ParticleWorkspace({
  canvas,
  onCanvasZoomChange,
  onToggleHideUi,
  generator,
  onSelectGenerator,
  parameters,
  colors,
  seed,
  quality,
  paused,
  reducedMotion,
  restartKey,
  clearTrailsKey,
  resetKey,
  interactionMode,
  onStatusChange,
  onError,
}) {
  return (
    <>
      <CanvasToolbar
        title="Particles"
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
        label="Particle systems"
        columns={3}
      />
      <ParticleCanvas
        width={canvas.width}
        height={canvas.height}
        background={canvas.background}
        zoom={canvas.zoom}
        generator={generator.selected}
        parameters={parameters}
        colors={colors}
        seed={seed}
        quality={quality}
        paused={paused}
        reducedMotion={reducedMotion}
        restartKey={restartKey}
        clearTrailsKey={clearTrailsKey}
        resetKey={resetKey}
        interactionMode={interactionMode}
        onStatusChange={onStatusChange}
        onError={onError}
      />
    </>
  )
}

export default ParticleWorkspace

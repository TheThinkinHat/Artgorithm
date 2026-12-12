import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import ArtCanvas from './components/canvas/ArtCanvas.jsx'
import CanvasToolbar from './components/canvas/CanvasToolbar.jsx'
import PatternGeneratorPicker from './components/canvas/PatternGeneratorPicker.jsx'
import ParticleWorkspace from './components/canvas/ParticleWorkspace.jsx'
import FractalWorkspace from './components/canvas/FractalWorkspace.jsx'
import PropertiesPanel from './components/layout/PropertiesPanel.jsx'
import Sidebar from './components/layout/Sidebar.jsx'
import StatusBar from './components/layout/StatusBar.jsx'
import TopBar from './components/layout/TopBar.jsx'
import SettingsWorkspace from './components/settings/SettingsWorkspace.jsx'
import HomeWorkspace from './components/home/HomeWorkspace.jsx'
import CreatorWorkspace from './components/home/CreatorWorkspace.jsx'
import OnboardingGuide from './components/onboarding/OnboardingGuide.jsx'
import Icon from './components/ui/Icon.jsx'
import PresetGallery from './components/workflow/PresetGallery.jsx'
import {
  ConfirmDeleteDialog,
  ExportDialog,
  RandomizeDialog,
  RenamePresetDialog,
  SavePresetDialog,
} from './components/workflow/WorkflowDialogs.jsx'
import {
  DEFAULT_COLOR_CONFIG,
  GENERATOR_BY_ID,
  DEFAULT_PATTERN_PARAMETERS,
} from './generators/patterns/index.js'
import {
  DEFAULT_PARTICLE_PARAMETERS,
  PARTICLE_GENERATORS,
  PARTICLE_GENERATOR_BY_ID,
} from './generators/particles/index.js'
import {
  DEFAULT_FRACTAL_PARAMETERS,
  FRACTAL_GENERATORS,
  FRACTAL_GENERATOR_BY_ID,
} from './generators/fractals/index.js'
import { DEFAULT_APP_STATE, useAppState } from './hooks/useAppState.js'
import { usePresets } from './hooks/usePresets.js'
import { createRandomSeed } from './utils/random.js'
import { randomizeArtworkState } from './utils/randomize.js'
import { writeOnboardingStatus } from './utils/onboarding.js'
import { createParticleResetScheduler } from './utils/particleResetScheduler.js'
import {
  createArtworkThumbnail,
  downloadArtwork,
  renderArtworkToCanvas,
} from './utils/exportArtwork.js'
import './styles/layout.css'

const WORKSPACE_NAMES = {
  home: 'Home',
  creator: 'Creator',
  patterns: 'Patterns',
  particles: 'Particles',
  fractals: 'Fractals',
  presets: 'Presets',
  settings: 'Settings',
}

function App() {
  const {
    state,
    updateState,
    resetState,
    storageError: workspaceStorageError,
  } = useAppState()
  const {
    presets,
    storageError,
    addPreset,
    renamePreset,
    deletePreset,
    duplicatePreset,
  } = usePresets()
  const [canvasError, setCanvasError] = useState('')
  const [lastArtworkWorkspace, setLastArtworkWorkspace] = useState(() =>
    state.lastArtworkWorkspace,
  )
  const [workflowDialog, setWorkflowDialog] = useState('')
  const [guideOpen, setGuideOpen] = useState(false)
  const [renameTarget, setRenameTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const feedbackTimerRef = useRef(0)
  const [hideUi, setHideUi] = useState(false)
  const [revealedEdge, setRevealedEdge] = useState('')
  const revealedEdgeRef = useRef('')
  const revealTimerRef = useRef(0)
  const [patternEnabled, setPatternEnabled] = useState(true)
  const [particlePaused, setParticlePaused] = useState(false)
  const [particleRestartKey, setParticleRestartKey] = useState(0)
  const [particleClearTrailsKey, setParticleClearTrailsKey] = useState(0)
  const [particleResetKey, setParticleResetKey] = useState(0)
  const [particleResetScheduler] = useState(() =>
    createParticleResetScheduler(
      () => setParticleResetKey((current) => current + 1),
    ),
  )
  const [particleInteractionMode, setParticleInteractionMode] = useState('attract')
  const [systemReducedMotion, setSystemReducedMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const {
    activeWorkspace,
    canvas,
    preferences,
    renderStatus,
    currentGenerator,
    parameters,
    particleGenerator,
    particleParameters,
    fractalGenerator,
    fractalParameters,
    colors,
    seed,
  } = state
  const activeGenerator = GENERATOR_BY_ID[currentGenerator]
  const activeParameters = parameters[currentGenerator]
  const activeParticleGenerator = PARTICLE_GENERATOR_BY_ID[particleGenerator]
  const activeParticleParameters = particleParameters[particleGenerator]
  const activeFractalGenerator = FRACTAL_GENERATOR_BY_ID[fractalGenerator]
  const activeFractalParameters = fractalParameters[fractalGenerator]
  const reducedMotion = preferences.reducedMotion || systemReducedMotion
  const artworkWorkspace = ['patterns', 'particles', 'fractals'].includes(activeWorkspace)
    ? activeWorkspace
    : lastArtworkWorkspace
  const isLandingWorkspace = activeWorkspace === 'home' || activeWorkspace === 'creator'
  const appBodyClass = isLandingWorkspace
    ? 'app-body app-body--home'
    : `app-body${activeWorkspace === 'presets' ? ' app-body--library' : ''}`
  const pattern = useMemo(() => ({
    generator: activeGenerator,
    parameters: activeParameters,
    colors,
    seed,
  }), [activeGenerator, activeParameters, colors, seed])

  const updateRenderStatus = useCallback(
    (status) => updateState((current) => ({ ...current, renderStatus: status })),
    [updateState],
  )

  useEffect(() => {
    document.documentElement.dataset.theme = preferences.theme
    const themeMeta = document.querySelector('meta[name="theme-color"]')
    if (themeMeta) {
      themeMeta.setAttribute('content', preferences.theme === 'light' ? '#f4f4f6' : '#0c0d10')
    }
  }, [preferences.theme])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updateSystemPreference = (event) => setSystemReducedMotion(event.matches)
    mediaQuery.addEventListener('change', updateSystemPreference)
    return () => mediaQuery.removeEventListener('change', updateSystemPreference)
  }, [])

  useEffect(() => () => window.clearTimeout(feedbackTimerRef.current), [])
  useEffect(() => () => particleResetScheduler.dispose(), [particleResetScheduler])
  useEffect(() => {
    if (!hideUi) {
      window.clearTimeout(revealTimerRef.current)
      return undefined
    }

    function updateReveal(edge) {
      if (revealedEdgeRef.current === edge) return
      revealedEdgeRef.current = edge
      setRevealedEdge(edge)
    }

    function handlePointerMove(event) {
      const threshold = 24
      let edge = ''
      if (event.clientX <= threshold) edge = 'left'
      else if (event.clientX >= window.innerWidth - threshold) edge = 'right'
      else if (event.clientY <= threshold) edge = 'top'

      window.clearTimeout(revealTimerRef.current)
      if (edge) {
        updateReveal(edge)
        return
      }

      const selector = revealedEdgeRef.current === 'left'
        ? '.sidebar'
        : revealedEdgeRef.current === 'right'
          ? '.properties-panel'
          : revealedEdgeRef.current === 'top'
            ? '.topbar'
            : ''
      const rect = selector ? document.querySelector(selector)?.getBoundingClientRect() : null
      if (
        rect
        && event.clientX >= rect.left
        && event.clientX <= rect.right
        && event.clientY >= rect.top
        && event.clientY <= rect.bottom
      ) {
        return
      }

      revealTimerRef.current = window.setTimeout(() => updateReveal(''), 180)
    }

    function handleKeyDown(event) {
      if (event.key !== 'Escape') return
      setHideUi(false)
      updateReveal('')
    }

    window.addEventListener('pointermove', handlePointerMove)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      window.removeEventListener('keydown', handleKeyDown)
      window.clearTimeout(revealTimerRef.current)
    }
  }, [hideUi])

  useEffect(() => {
    const message = workspaceStorageError || storageError
    if (message) showFeedback(message, 'error')
  }, [storageError, workspaceStorageError])

  function showFeedback(message, kind = 'success') {
    window.clearTimeout(feedbackTimerRef.current)
    setFeedback({ message, kind })
    feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3200)
  }

  function getArtworkConfiguration(workspace = artworkWorkspace, sourceState = state) {
    if (workspace === 'particles') {
      const generator = PARTICLE_GENERATOR_BY_ID[sourceState.particleGenerator]
      return {
        category: workspace,
        generatorId: generator.id,
        generator,
        parameters: sourceState.particleParameters[generator.id],
        colors: sourceState.colors,
        seed: sourceState.seed,
        canvas: sourceState.canvas,
        rendering: {
          quality: sourceState.preferences.quality,
          pixelRatio: Math.min(2, window.devicePixelRatio || 1),
        },
      }
    }
    if (workspace === 'fractals') {
      const generator = FRACTAL_GENERATOR_BY_ID[sourceState.fractalGenerator]
      return {
        category: workspace,
        generatorId: generator.id,
        generator,
        parameters: sourceState.fractalParameters[generator.id],
        colors: sourceState.colors,
        seed: sourceState.seed,
        canvas: sourceState.canvas,
        rendering: {
          quality: sourceState.preferences.quality,
          pixelRatio: Math.min(2, window.devicePixelRatio || 1),
        },
      }
    }
    const generator = GENERATOR_BY_ID[sourceState.currentGenerator]
    return {
      category: 'patterns',
      generatorId: generator.id,
      generator,
      parameters: sourceState.parameters[generator.id],
      colors: sourceState.colors,
      seed: sourceState.seed,
      canvas: sourceState.canvas,
      rendering: {
        quality: sourceState.preferences.quality,
        pixelRatio: Math.min(2, window.devicePixelRatio || 1),
      },
    }
  }

  function updateCanvas(patch) {
    updateState((current) => ({
      ...current,
      canvas: { ...current.canvas, ...patch },
    }))
  }

  const changeWorkspace = useCallback((workspace) => {
    if (!['patterns', 'particles', 'fractals'].includes(workspace)) {
      setHideUi(false)
      setRevealedEdge('')
      revealedEdgeRef.current = ''
    }
    updateState((current) => ({
      ...current,
      activeWorkspace: workspace,
      ...(['patterns', 'particles', 'fractals'].includes(workspace)
        ? { lastArtworkWorkspace: workspace }
        : {}),
    }))
    if (['patterns', 'particles', 'fractals'].includes(workspace)) {
      setLastArtworkWorkspace(workspace)
    }
  }, [updateState])

  const closeGuide = useCallback((status = 'dismissed') => {
    setGuideOpen(false)
    if (!writeOnboardingStatus(status)) {
      window.clearTimeout(feedbackTimerRef.current)
      setFeedback({ message: 'Your guide preference could not be saved in this browser.', kind: 'error' })
      feedbackTimerRef.current = window.setTimeout(() => setFeedback(null), 3200)
    }
  }, [])
  const startGuide = useCallback(() => {
    changeWorkspace('home')
    setGuideOpen(true)
  }, [changeWorkspace])

  function changeZoom(zoom) {
    updateCanvas({ zoom: Math.min(2, Math.max(0.25, zoom)) })
  }

  function changeTheme(theme) {
    updateState((current) => ({
      ...current,
      preferences: { ...current.preferences, theme },
    }))
  }

  function selectGenerator(generatorId) {
    setPatternEnabled(true)
    updateState((current) => ({ ...current, currentGenerator: generatorId }))
  }

  function selectParticleGenerator(generatorId) {
    setParticlePaused(false)
    updateState((current) => ({ ...current, particleGenerator: generatorId }))
  }

  function selectFractalGenerator(generatorId) {
    updateState((current) => ({ ...current, fractalGenerator: generatorId }))
  }

  function updateParameter(key, value) {
    const control = activeGenerator.controls.find((item) => item.key === key)
    if (!control) return

    let nextValue = value
    if (control.type === 'range' || control.type === 'number') {
      if (!Number.isFinite(value)) return
      const clampedValue = Math.min(control.max, Math.max(control.min, value))
      nextValue = control.min
        + Math.round((clampedValue - control.min) / control.step) * control.step
      nextValue = Number(nextValue.toFixed(5))
    } else if (control.options) {
      if (!control.options.some(([option]) => option === value)) return
    } else if (control.type === 'toggle' && typeof value !== 'boolean') {
      return
    } else if (control.type === 'color' && !/^#[\da-f]{6}$/i.test(value)) {
      return
    }

    setPatternEnabled(true)
    updateState((current) => ({
      ...current,
      parameters: {
        ...current.parameters,
        [current.currentGenerator]: {
          ...current.parameters[current.currentGenerator],
          [key]: nextValue,
        },
      },
    }))
  }

  function updateToolParameter(type, key, value) {
    const generators = type === 'particle' ? PARTICLE_GENERATORS : FRACTAL_GENERATORS
    const selectedId = type === 'particle' ? particleGenerator : fractalGenerator
    const generator = generators.find((item) => item.id === selectedId)
    const control = generator?.controls.find((item) => item.key === key)
    if (!control) return

    let nextValue = value
    if (control.type === 'range' || control.type === 'number') {
      if (!Number.isFinite(value)) return
      const clampedValue = Math.min(control.max, Math.max(control.min, value))
      nextValue = control.min
        + Math.round((clampedValue - control.min) / control.step) * control.step
      nextValue = Number(nextValue.toFixed(5))
    } else if (control.options) {
      const matchingOption = control.options.find(([option]) => String(option) === String(value))
      if (!matchingOption) return
      nextValue = matchingOption[0]
    } else if (control.type === 'toggle' && typeof value !== 'boolean') {
      return
    }

    const parametersKey = type === 'particle' ? 'particleParameters' : 'fractalParameters'
    const idKey = type === 'particle' ? 'particleGenerator' : 'fractalGenerator'
    updateState((current) => ({
      ...current,
      [parametersKey]: {
        ...current[parametersKey],
        [current[idKey]]: {
          ...current[parametersKey][current[idKey]],
          [key]: nextValue,
        },
      },
    }))
  }

  function beginParticleEdit() {
    particleResetScheduler.begin()
  }

  function endParticleEdit(immediate = false) {
    particleResetScheduler.end(immediate)
  }

  function updateFractalPan(deltaReal, deltaImag) {
    updateState((current) => {
      const generator = FRACTAL_GENERATOR_BY_ID[current.fractalGenerator]
      const currentParameters = current.fractalParameters[current.fractalGenerator]
      const realControl = generator.controls.find((control) => control.key === 'centerReal')
      const imaginaryControl = generator.controls.find((control) => control.key === 'centerImag')
      return {
        ...current,
        fractalParameters: {
          ...current.fractalParameters,
          [current.fractalGenerator]: {
            ...currentParameters,
            centerReal: Number(Math.min(
              realControl.max,
              Math.max(realControl.min, currentParameters.centerReal + deltaReal),
            ).toFixed(5)),
            centerImag: Number(Math.min(
              imaginaryControl.max,
              Math.max(imaginaryControl.min, currentParameters.centerImag + deltaImag),
            ).toFixed(5)),
          },
        },
      }
    })
  }

  function updateColors(patch) {
    setPatternEnabled(true)
    updateState((current) => ({
      ...current,
      colors: {
        ...current.colors,
        ...patch,
        ...(patch.palette && !patch.palettePreset ? { palettePreset: 'custom' } : {}),
      },
    }))
  }

  function resetParameters() {
    setPatternEnabled(true)
    updateState((current) => ({
      ...current,
      parameters: {
        ...current.parameters,
        [current.currentGenerator]: { ...DEFAULT_PATTERN_PARAMETERS[current.currentGenerator] },
      },
    }))
  }

  function resetToolParameters(type) {
    const parametersKey = type === 'particle' ? 'particleParameters' : 'fractalParameters'
    const idKey = type === 'particle' ? 'particleGenerator' : 'fractalGenerator'
    const defaults = type === 'particle' ? DEFAULT_PARTICLE_PARAMETERS : DEFAULT_FRACTAL_PARAMETERS
    updateState((current) => ({
      ...current,
      [parametersKey]: {
        ...current[parametersKey],
        [current[idKey]]: { ...defaults[current[idKey]] },
      },
    }))
  }

  function resetFractalView() {
    updateState((current) => {
      const defaults = DEFAULT_FRACTAL_PARAMETERS[current.fractalGenerator]
      const currentParameters = current.fractalParameters[current.fractalGenerator]
      const reset = {}
      for (const key of ['zoom', 'centerReal', 'centerImag']) {
        if (key in defaults) reset[key] = defaults[key]
      }
      return {
        ...current,
        fractalParameters: {
          ...current.fractalParameters,
          [current.fractalGenerator]: { ...currentParameters, ...reset },
        },
      }
    })
  }

  function changeFractalZoom(zoom) {
    updateToolParameter('fractal', 'zoom', zoom)
  }

  function resetColors() {
    setPatternEnabled(true)
    updateState((current) => ({
      ...current,
      colors: {
        ...DEFAULT_COLOR_CONFIG,
        palette: DEFAULT_COLOR_CONFIG.palette.slice(),
      },
      canvas: {
        ...current.canvas,
        background: DEFAULT_APP_STATE.canvas.background,
      },
    }))
  }

  function regenerate() {
    setPatternEnabled(true)
    updateState((current) => ({
      ...current,
      seed: createRandomSeed(),
    }))
  }

  function handleSeedChange(nextSeed) {
    setPatternEnabled(true)
    updateState((current) => ({ ...current, seed: nextSeed }))
  }

  async function copySeed() {
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error('Clipboard access is unavailable in this browser.')
      }
      await navigator.clipboard.writeText(String(seed))
      showFeedback('Seed copied to clipboard.')
    } catch (error) {
      console.error('Unable to copy the artwork seed.', error)
      showFeedback(error.message || 'Unable to copy the seed.', 'error')
    }
  }

  function applyRandomization(options) {
    const baseState = artworkWorkspace === activeWorkspace
      ? state
      : { ...state, activeWorkspace: artworkWorkspace }
    const randomized = randomizeArtworkState(baseState, options)
    updateState((current) => ({
      ...current,
      ...randomized,
      lastArtworkWorkspace: randomized.activeWorkspace,
      renderStatus: 'Ready',
    }))
    setLastArtworkWorkspace(randomized.activeWorkspace)
    setPatternEnabled(true)
    setParticlePaused(false)
    setParticleRestartKey((current) => current + 1)
    setParticleClearTrailsKey((current) => current + 1)
    setCanvasError('')
    setWorkflowDialog('')
    showFeedback('Artwork randomized.')
  }

  async function saveCurrentPreset(name) {
    try {
      const configuration = getArtworkConfiguration()
      const thumbnail = await createArtworkThumbnail(configuration)
      const preset = addPreset({
        ...configuration,
        name,
        thumbnail,
        rendering: configuration.rendering,
        createdAt: new Date().toISOString(),
      })
      if (!preset) {
        showFeedback('Preset was not saved. Check local storage availability.', 'error')
        return false
      }
      showFeedback(`Saved “${preset.name}” to presets.`)
      return true
    } catch (error) {
      console.error('Unable to create the preset preview.', error)
      showFeedback(error.message || 'Unable to save this preset.', 'error')
      return false
    }
  }

  async function exportCurrentArtwork(options) {
    const configuration = getArtworkConfiguration()
    const exportCanvas = await renderArtworkToCanvas(configuration, options, options.onProgress)
    await downloadArtwork(exportCanvas, options.filename)
    showFeedback('PNG export is ready.')
  }

  function loadPreset(preset) {
    updateState((current) => {
      const next = {
        ...current,
        activeWorkspace: preset.category,
        lastArtworkWorkspace: preset.category,
        colors: preset.colors,
        canvas: preset.canvas,
        seed: preset.seed,
        preferences: {
          ...current.preferences,
          quality: preset.rendering.quality,
        },
        renderStatus: 'Ready',
      }
      if (preset.category === 'patterns') {
        return {
          ...next,
          currentGenerator: preset.generatorId,
          parameters: {
            ...current.parameters,
            [preset.generatorId]: preset.parameters,
          },
        }
      }
      if (preset.category === 'particles') {
        return {
          ...next,
          particleGenerator: preset.generatorId,
          particleParameters: {
            ...current.particleParameters,
            [preset.generatorId]: preset.parameters,
          },
        }
      }
      return {
        ...next,
        fractalGenerator: preset.generatorId,
        fractalParameters: {
          ...current.fractalParameters,
          [preset.generatorId]: preset.parameters,
        },
      }
    })
    setLastArtworkWorkspace(preset.category)
    setPatternEnabled(true)
    setParticlePaused(false)
    setParticleRestartKey((current) => current + 1)
    setParticleClearTrailsKey((current) => current + 1)
    setCanvasError('')
    showFeedback(`Loaded “${preset.name}”.`)
  }

  function handleRenamePreset(id, name) {
    if (renamePreset(id, name)) {
      showFeedback('Preset renamed.')
      return true
    }
    showFeedback(storageError || 'Unable to rename the preset.', 'error')
    return false
  }

  function handleDuplicatePreset(id) {
    const duplicate = duplicatePreset(id)
    if (duplicate) showFeedback(`Created “${duplicate.name}”.`)
    else showFeedback(storageError || 'Unable to duplicate the preset.', 'error')
  }

  function handleDeletePreset(id) {
    if (deletePreset(id)) {
      showFeedback('Preset deleted.')
      setDeleteTarget(null)
      return
    }
    showFeedback(storageError || 'Unable to delete the preset.', 'error')
  }

  function resetCanvas() {
    setCanvasError('')
    setPatternEnabled(false)
  }

  function restoreDefaults() {
    setCanvasError('')
    setPatternEnabled(true)
    setParticlePaused(false)
    setParticleInteractionMode('attract')
    setParticleRestartKey((current) => current + 1)
    setParticleClearTrailsKey((current) => current + 1)
    resetState()
    setLastArtworkWorkspace('patterns')
  }

  return (
    <div
      className={`app-shell${isLandingWorkspace ? ' app-shell--home' : ''}${hideUi ? ' app-shell--hide-ui' : ''}${revealedEdge ? ` app-shell--edge-${revealedEdge}` : ''}`}
      data-theme={preferences.theme}
    >
      {!isLandingWorkspace && (
        <TopBar
          onOpenSettings={() => changeWorkspace('settings')}
          onOpenGuide={startGuide}
          onRandomize={() => setWorkflowDialog('randomize')}
          onExport={() => setWorkflowDialog('export')}
          onSavePreset={() => setWorkflowDialog('save')}
          canManageArtwork={activeWorkspace !== 'settings'}
          onGoHome={() => changeWorkspace('home')}
          hideUi={hideUi}
          onToggleHideUi={() => {
            setHideUi(false)
            setRevealedEdge('')
            revealedEdgeRef.current = ''
          }}
        />
      )}
      <div className={appBodyClass}>
        {!isLandingWorkspace && <Sidebar activeWorkspace={activeWorkspace} onSelect={changeWorkspace} />}
        <main
          className={`workspace${isLandingWorkspace ? ' workspace--home' : ''}`}
          aria-label={`${WORKSPACE_NAMES[activeWorkspace]} workspace`}
        >
          {activeWorkspace === 'home' && (
            <HomeWorkspace
              onOpenStudio={() => changeWorkspace('patterns')}
              onOpenGuide={startGuide}
              onSelectWorkspace={changeWorkspace}
              onOpenCreator={() => changeWorkspace('creator')}
              reducedMotion={reducedMotion}
              theme={preferences.theme}
            />
          )}
          {activeWorkspace === 'creator' && (
            <CreatorWorkspace
              onSelectWorkspace={changeWorkspace}
              reducedMotion={reducedMotion}
              theme={preferences.theme}
            />
          )}
          {activeWorkspace === 'patterns' && (
            <>
              <CanvasToolbar
                title="Patterns"
                width={canvas.width}
                height={canvas.height}
                zoom={canvas.zoom}
                onZoomChange={changeZoom}
                onFit={() => changeZoom(1)}
                onToggleHideUi={() => setHideUi(true)}
              />
              <PatternGeneratorPicker
                activeGenerator={currentGenerator}
                onSelect={selectGenerator}
              />
              <ArtCanvas
                width={canvas.width}
                height={canvas.height}
                background={canvas.background}
                zoom={canvas.zoom}
                pattern={pattern}
                patternEnabled={patternEnabled}
                quality={preferences.quality}
                onStatusChange={updateRenderStatus}
                onError={setCanvasError}
              />
            </>
          )}
          {activeWorkspace === 'particles' && (
            <ParticleWorkspace
              canvas={canvas}
              onCanvasZoomChange={changeZoom}
              onToggleHideUi={() => setHideUi(true)}
              generator={{
                items: PARTICLE_GENERATORS,
                activeId: particleGenerator,
                selected: activeParticleGenerator,
              }}
              onSelectGenerator={selectParticleGenerator}
              parameters={activeParticleParameters}
              colors={colors}
              seed={seed}
              paused={particlePaused}
              reducedMotion={reducedMotion}
              quality={preferences.quality}
              restartKey={particleRestartKey}
              clearTrailsKey={particleClearTrailsKey}
              resetKey={particleResetKey}
              interactionMode={particleInteractionMode}
              onStatusChange={updateRenderStatus}
              onError={setCanvasError}
            />
          )}
          {activeWorkspace === 'fractals' && (
            <FractalWorkspace
              canvas={canvas}
              onCanvasZoomChange={changeZoom}
              onToggleHideUi={() => setHideUi(true)}
              generator={{
                items: FRACTAL_GENERATORS,
                activeId: fractalGenerator,
                selected: activeFractalGenerator,
              }}
              onSelectGenerator={selectFractalGenerator}
              parameters={activeFractalParameters}
              colors={colors}
              seed={seed}
              quality={preferences.quality}
              onPan={updateFractalPan}
              onStatusChange={updateRenderStatus}
              onError={setCanvasError}
            />
          )}
          {activeWorkspace === 'settings' && (
            <SettingsWorkspace
              theme={preferences.theme}
              onThemeChange={changeTheme}
              reducedMotion={preferences.reducedMotion}
              quality={preferences.quality}
              onQualityChange={(quality) => {
                updateState((current) => ({
                  ...current,
                  preferences: { ...current.preferences, quality },
                }))
              }}
              onReducedMotionChange={(reduced) => {
                updateState((current) => ({
                  ...current,
                  preferences: { ...current.preferences, reducedMotion: reduced },
                }))
              }}
              onResetPreferences={restoreDefaults}
            />
          )}
          {activeWorkspace === 'presets' && (
            <PresetGallery
              presets={presets}
              storageError={storageError}
              onLoad={loadPreset}
              onRename={setRenameTarget}
              onDuplicate={handleDuplicatePreset}
              onDelete={setDeleteTarget}
              onCreate={() => setWorkflowDialog('save')}
            />
          )}
        </main>
        {['patterns', 'particles', 'fractals'].includes(activeWorkspace) && (
          <PropertiesPanel
            workspace={activeWorkspace}
            canvas={canvas}
            onCanvasChange={updateCanvas}
            onZoomChange={changeZoom}
            onFit={() => changeZoom(1)}
            onResetCanvas={resetCanvas}
            generator={activeGenerator}
            parameters={activeParameters}
            onParameterChange={updateParameter}
            onResetParameters={resetParameters}
            colors={colors}
            onColorChange={updateColors}
            onResetColors={resetColors}
            onRegenerate={regenerate}
            seed={seed}
            onSeedChange={handleSeedChange}
            onCopySeed={copySeed}
            particleGenerator={activeParticleGenerator}
            particleParameters={activeParticleParameters}
            onParticleParameterChange={(key, value) => updateToolParameter('particle', key, value)}
            onResetParticleParameters={() => resetToolParameters('particle')}
            particlePaused={particlePaused}
            onToggleParticlePaused={() => setParticlePaused((current) => !current)}
            onRestartParticles={() => setParticleRestartKey((current) => current + 1)}
            onClearParticleTrails={() => setParticleClearTrailsKey((current) => current + 1)}
            particleInteractionMode={particleInteractionMode}
            onParticleInteractionModeChange={setParticleInteractionMode}
            onParticleEditStart={beginParticleEdit}
            onParticleEditEnd={endParticleEdit}
            fractalGenerator={activeFractalGenerator}
            fractalParameters={activeFractalParameters}
            onFractalParameterChange={(key, value) => updateToolParameter('fractal', key, value)}
            onResetFractalParameters={() => resetToolParameters('fractal')}
            onResetFractalView={resetFractalView}
            onFractalZoomChange={changeFractalZoom}
          />
        )}
      </div>
      {!isLandingWorkspace && (
        <StatusBar
          width={canvas.width}
          height={canvas.height}
          zoom={canvas.zoom}
          renderStatus={['settings', 'presets'].includes(activeWorkspace) ? 'Idle' : renderStatus}
          canvasError={['settings', 'presets'].includes(activeWorkspace) ? '' : canvasError}
        />
      )}
      {hideUi && (
        <button
          className="hide-ui-reveal"
          type="button"
          onClick={() => {
            setHideUi(false)
            setRevealedEdge('')
            revealedEdgeRef.current = ''
          }}
          aria-label="Show interface"
        >
          <Icon name="menu" size={18} />
          <span>Show interface</span>
        </button>
      )}
      {guideOpen && (
        <OnboardingGuide
          activeWorkspace={activeWorkspace}
          onNavigate={changeWorkspace}
          onClose={closeGuide}
        />
      )}
      {feedback && (
        <div
          className={`workflow-toast workflow-toast--${feedback.kind}`}
          role={feedback.kind === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </div>
      )}
      {workflowDialog === 'save' && (
        <SavePresetDialog
          defaultName={`${getArtworkConfiguration().generator.name} study`}
          onClose={() => setWorkflowDialog('')}
          onSave={saveCurrentPreset}
        />
      )}
      {workflowDialog === 'randomize' && (
        <RandomizeDialog
          state={artworkWorkspace === activeWorkspace ? state : { ...state, activeWorkspace: artworkWorkspace }}
          onClose={() => setWorkflowDialog('')}
          onApply={applyRandomization}
        />
      )}
      {workflowDialog === 'export' && (
        <ExportDialog
          configuration={getArtworkConfiguration()}
          onClose={() => setWorkflowDialog('')}
          onExport={exportCurrentArtwork}
        />
      )}
      {renameTarget && (
        <RenamePresetDialog
          preset={renameTarget}
          onClose={() => setRenameTarget(null)}
          onRename={handleRenamePreset}
        />
      )}
      {deleteTarget && (
        <ConfirmDeleteDialog
          preset={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleDeletePreset}
        />
      )}
    </div>
  )
}

export default App

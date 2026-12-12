import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import {
  DEFAULT_COLOR_CONFIG,
  DEFAULT_GENERATOR_ID,
  DEFAULT_PATTERN_PARAMETERS,
  GENERATOR_BY_ID,
  PATTERN_GENERATORS,
} from '../generators/patterns/index.js'
import {
  DEFAULT_PARTICLE_PARAMETERS,
  PARTICLE_GENERATORS,
  PARTICLE_GENERATOR_BY_ID,
} from '../generators/particles/index.js'
import {
  DEFAULT_FRACTAL_PARAMETERS,
  FRACTAL_GENERATORS,
  FRACTAL_GENERATOR_BY_ID,
} from '../generators/fractals/index.js'
import {
  normalizeCanvasSettings,
  normalizeColors,
  normalizeParameters,
  normalizeSeed,
} from '../utils/configuration.js'
import { normalizeQualityMode } from '../utils/renderQuality.js'
import {
  getWorkspaceStorageStatus,
  publishWorkspaceStorageStatus,
  subscribeToWorkspaceStorageStatus,
} from '../utils/workspaceStorageStatus.js'

const STORAGE_KEY = 'generative-art-playground:workspace'
const STORAGE_VERSION = 3
const WORKSPACES = new Set(['home', 'patterns', 'particles', 'fractals', 'presets', 'settings'])
const ARTWORK_WORKSPACES = new Set(['patterns', 'particles', 'fractals'])
const THEMES = new Set(['dark', 'light'])

export const DEFAULT_APP_STATE = {
  activeWorkspace: 'home',
  lastArtworkWorkspace: 'patterns',
  currentGenerator: DEFAULT_GENERATOR_ID,
  parameters: DEFAULT_PATTERN_PARAMETERS,
  particleGenerator: 'flow-field',
  particleParameters: DEFAULT_PARTICLE_PARAMETERS,
  fractalGenerator: 'tree',
  fractalParameters: DEFAULT_FRACTAL_PARAMETERS,
  colors: DEFAULT_COLOR_CONFIG,
  seed: 24681357,
  renderStatus: 'Ready',
  canvas: {
    width: 1200,
    height: 800,
    background: '#111318',
    zoom: 1,
  },
  preferences: {
    theme: 'dark',
    reducedMotion: false,
    quality: 'balanced',
  },
}

function loadAppState() {
  try {
    const savedState = window.localStorage.getItem(STORAGE_KEY)
    if (!savedState) return { state: DEFAULT_APP_STATE, error: '' }

    const parsedState = JSON.parse(savedState)
    const storedVersion = parsedState?.version ?? 1
    if (!parsedState || typeof parsedState !== 'object'
      || !Number.isInteger(storedVersion)
      || storedVersion < 1
      || storedVersion > STORAGE_VERSION) {
      throw new Error('Unsupported workspace storage version.')
    }
    const preferences = parsedState?.preferences

    return {
      state: {
        activeWorkspace: WORKSPACES.has(parsedState?.activeWorkspace)
          ? parsedState.activeWorkspace
          : DEFAULT_APP_STATE.activeWorkspace,
        lastArtworkWorkspace: ARTWORK_WORKSPACES.has(parsedState?.lastArtworkWorkspace)
          ? parsedState.lastArtworkWorkspace
          : ARTWORK_WORKSPACES.has(parsedState?.activeWorkspace)
            ? parsedState.activeWorkspace
            : DEFAULT_APP_STATE.lastArtworkWorkspace,
        particleGenerator: PARTICLE_GENERATOR_BY_ID[parsedState?.particleGenerator]
          ? parsedState.particleGenerator
          : DEFAULT_APP_STATE.particleGenerator,
        particleParameters: normalizeParameters(
          parsedState?.particleParameters,
          PARTICLE_GENERATORS,
        ),
        fractalGenerator: FRACTAL_GENERATOR_BY_ID[parsedState?.fractalGenerator]
          ? parsedState.fractalGenerator
          : DEFAULT_APP_STATE.fractalGenerator,
        fractalParameters: normalizeParameters(
          parsedState?.fractalParameters,
          FRACTAL_GENERATORS,
        ),
        currentGenerator: GENERATOR_BY_ID[parsedState?.currentGenerator]
          ? parsedState.currentGenerator
          : DEFAULT_APP_STATE.currentGenerator,
        parameters: normalizeParameters(parsedState?.parameters, PATTERN_GENERATORS),
        colors: normalizeColors(parsedState?.colors),
        seed: normalizeSeed(parsedState?.seed, DEFAULT_APP_STATE.seed),
        renderStatus: 'Ready',
        canvas: normalizeCanvasSettings(parsedState?.canvas),
        preferences: {
          theme: THEMES.has(preferences?.theme)
            ? preferences.theme
            : DEFAULT_APP_STATE.preferences.theme,
          reducedMotion: preferences?.reducedMotion === true,
          quality: normalizeQualityMode(preferences?.quality),
        },
      },
      error: '',
    }
  } catch (error) {
    console.warn('Unable to load saved workspace preferences.', error)
    return {
      state: DEFAULT_APP_STATE,
      error: 'Saved workspace settings could not be read; defaults were loaded.',
    }
  }
}

export function useAppState() {
  const [initial] = useState(loadAppState)
  const [state, setState] = useState(initial.state)
  const storageError = useSyncExternalStore(
    subscribeToWorkspaceStorageStatus,
    getWorkspaceStorageStatus,
    getWorkspaceStorageStatus,
  )
  const initialLoadErrorRef = useRef(Boolean(initial.error))
  const {
    activeWorkspace,
    lastArtworkWorkspace,
    canvas,
    preferences,
    currentGenerator,
    parameters,
    particleGenerator,
    particleParameters,
    fractalGenerator,
    fractalParameters,
    colors,
    seed,
  } = state

  useEffect(() => {
    if (initial.error) publishWorkspaceStorageStatus(initial.error)
  }, [initial.error])

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: STORAGE_VERSION,
          activeWorkspace,
          lastArtworkWorkspace,
          canvas,
          preferences,
          currentGenerator,
          parameters,
          particleGenerator,
          particleParameters,
          fractalGenerator,
          fractalParameters,
          colors,
          seed,
        }),
      )
      if (initialLoadErrorRef.current) {
        initialLoadErrorRef.current = false
      } else {
        publishWorkspaceStorageStatus('')
      }
    } catch (error) {
      console.error('Unable to save workspace preferences.', error)
      publishWorkspaceStorageStatus(
        'Workspace settings could not be saved. Changes remain active until this page is closed.',
      )
    }
  }, [
    activeWorkspace,
    lastArtworkWorkspace,
    canvas,
    preferences,
    currentGenerator,
    parameters,
    particleGenerator,
    particleParameters,
    fractalGenerator,
    fractalParameters,
    colors,
    seed,
  ])

  const updateState = useCallback((updater) => {
    setState((currentState) =>
      typeof updater === 'function' ? updater(currentState) : updater,
    )
  }, [])

  const resetState = useCallback(() => {
    setState(DEFAULT_APP_STATE)
  }, [])

  return { state, updateState, resetState, storageError }
}

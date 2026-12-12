import { useCallback, useRef, useState } from 'react'
import { createRandomSeed } from '../utils/random.js'
import { readPresets, writePresets } from '../utils/presets.js'
import { CONFIGURATION_VERSION, validatePreset } from '../utils/configuration.js'

function createPresetId(existingPresets) {
  const existingIds = new Set(existingPresets.map(({ id }) => id))
  let id = `preset-${createRandomSeed().toString(36)}-${Date.now().toString(36)}`
  while (existingIds.has(id)) id = `${id}-copy`
  return id
}

function getInitialPresets() {
  try {
    return readPresets(window.localStorage)
  } catch (error) {
    console.warn('Unable to access saved presets.', error)
    return { presets: [], error }
  }
}

export function usePresets() {
  const [initial] = useState(getInitialPresets)
  const [presets, setPresets] = useState(initial.presets)
  const presetsRef = useRef(initial.presets)
  const [storageError, setStorageError] = useState(initial.error?.message ?? '')

  const commit = useCallback((nextPresets) => {
    try {
      const result = writePresets(nextPresets, window.localStorage)
      if (!result.success) throw result.error
      presetsRef.current = nextPresets
      setPresets(nextPresets)
      setStorageError('')
      return true
    } catch (error) {
      console.error('Unable to save the preset library.', error)
      setStorageError(error.message || 'Preset storage is unavailable.')
      return false
    }
  }, [])

  const addPreset = useCallback((value) => {
    const preset = validatePreset({
      ...value,
      version: CONFIGURATION_VERSION,
      id: createPresetId(presetsRef.current),
    })
    if (!preset) {
      setStorageError('This preset configuration is invalid.')
      return null
    }
    return commit([preset, ...presetsRef.current]) ? preset : null
  }, [commit])

  const renamePreset = useCallback((id, name) => {
    const trimmedName = name.trim().slice(0, 80)
    if (!trimmedName) return false
    const next = presetsRef.current.map((preset) =>
      preset.id === id ? { ...preset, name: trimmedName } : preset,
    )
    return commit(next)
  }, [commit])

  const deletePreset = useCallback((id) => {
    return commit(presetsRef.current.filter((preset) => preset.id !== id))
  }, [commit])

  const duplicatePreset = useCallback((id) => {
    const original = presetsRef.current.find((preset) => preset.id === id)
    if (!original) return null
    const copy = validatePreset({
      ...original,
      id: createPresetId(presetsRef.current),
      name: `${original.name} copy`.slice(0, 80),
      createdAt: new Date().toISOString(),
    })
    return commit([copy, ...presetsRef.current]) ? copy : null
  }, [commit])

  return {
    presets,
    storageError,
    addPreset,
    renamePreset,
    deletePreset,
    duplicatePreset,
  }
}

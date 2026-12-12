import { validatePreset } from './configuration.js'

export const PRESET_STORAGE_KEY = 'generative-art-playground:presets'
export const PRESET_STORAGE_VERSION = 1

export function readPresets(storage) {
  try {
    const stored = storage.getItem(PRESET_STORAGE_KEY)
    if (!stored) return { presets: [], error: null }

    const parsed = JSON.parse(stored)
    if (parsed?.version !== PRESET_STORAGE_VERSION || !Array.isArray(parsed.presets)) {
      throw new Error('Saved presets use an unsupported storage format.')
    }

    return {
      presets: parsed.presets.map(validatePreset).filter(Boolean),
      error: null,
    }
  } catch (error) {
    console.warn('Unable to load saved presets.', error)
    return { presets: [], error }
  }
}

export function writePresets(presets, storage) {
  try {
    storage.setItem(PRESET_STORAGE_KEY, JSON.stringify({
      version: PRESET_STORAGE_VERSION,
      presets,
    }))
    return { success: true, error: null }
  } catch (error) {
    return { success: false, error }
  }
}

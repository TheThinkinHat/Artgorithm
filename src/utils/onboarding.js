export const ONBOARDING_STORAGE_KEY = 'generative-art-playground:onboarding'

export const GUIDE_STEPS = [
  {
    title: 'Welcome to the Studio',
    description: 'Artgorithm is your browser-based algorithmic art creation environment. Start from Home, then open a workspace whenever you want to make something.',
    workspace: 'home',
    target: '[data-tour="home-hero"]',
  },
  {
    title: 'Explore Creative Tools',
    description: 'Use the sidebar to move between Patterns, Particles, Fractals, saved Presets, and Settings. Your generator choices and artwork settings stay with you as you switch.',
    workspace: 'patterns',
    target: '[data-tour="sidebar"]',
  },
  {
    title: 'Understand the Canvas',
    description: 'The canvas shows the generated artwork. Use the zoom controls and dimensions to shape your view; particle and fractal canvases also respond to direct interaction.',
    workspace: 'patterns',
    target: '[data-tour="artboard"]',
  },
  {
    title: 'Customize Your Artwork',
    description: 'Choose a generator, then use the Properties panel to adjust its parameters, palette, and background. Changes redraw the artwork as you work.',
    workspace: 'patterns',
    target: '[data-tour="properties"]',
  },
  {
    title: 'Generate and Experiment',
    description: 'Randomize from the top bar to explore new combinations. A seed makes a composition reproducible; keep the same seed and settings to recreate it.',
    workspace: 'patterns',
    target: '[data-tour="seed-control"]',
  },
  {
    title: 'Save and Export',
    description: 'Save a composition as a local preset, then find it in Presets. Export creates a PNG of the artwork with selectable dimensions—not a screenshot of the interface.',
    workspace: 'patterns',
    target: '[data-tour="workflow-actions"]',
  },
]

export function readOnboardingStatus(storage) {
  try {
    const stored = (storage ?? window.localStorage).getItem(ONBOARDING_STORAGE_KEY)
    if (!stored) return { completed: false, dismissed: false }
    const parsed = JSON.parse(stored)
    return {
      completed: parsed?.version === 1 && parsed.completed === true,
      dismissed: parsed?.version === 1 && parsed.dismissed === true,
    }
  } catch (error) {
    console.warn('Unable to read onboarding preferences.', error)
    return { completed: false, dismissed: false }
  }
}

export function writeOnboardingStatus(status, storage) {
  try {
    const targetStorage = storage ?? window.localStorage
    const current = readOnboardingStatus(targetStorage)
    targetStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({
      version: 1,
      completed: current.completed || status === 'completed',
      dismissed: current.dismissed || status === 'dismissed',
    }))
    return true
  } catch (error) {
    console.error('Unable to save onboarding preferences.', error)
    return false
  }
}

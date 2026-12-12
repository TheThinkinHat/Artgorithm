const SHARED_APPEARANCE = [
  { key: 'particleCount', label: 'Particle count', type: 'range', min: 100, max: 2400, step: 50, group: 'Structure' },
  { key: 'particleSize', label: 'Particle size', type: 'range', min: 0.7, max: 5, step: 0.1, group: 'Appearance' },
]

export const PARTICLE_GENERATORS = [
  {
    id: 'flow-field',
    name: 'Flow Field',
    description: 'Particles tracing a mathematical vector field',
    icon: 'flowField',
    mode: 'flow-field',
    defaults: {
      particleCount: 900,
      fieldScale: 0.006,
      fieldStrength: 1.2,
      noiseFrequency: 1.2,
      speed: 1.7,
      particleSize: 1.5,
      trailLength: 28,
      trailOpacity: 0.18,
      fieldRotation: 0,
    },
    controls: [
      ...SHARED_APPEARANCE,
      { key: 'fieldScale', label: 'Field scale', type: 'range', min: 0.001, max: 0.02, step: 0.001, group: 'Geometry' },
      { key: 'fieldStrength', label: 'Field strength', type: 'range', min: 0.2, max: 2, step: 0.1, group: 'Geometry' },
      { key: 'noiseFrequency', label: 'Noise frequency', type: 'range', min: 0.3, max: 3, step: 0.1, group: 'Geometry' },
      { key: 'speed', label: 'Particle speed', type: 'range', min: 0.2, max: 5, step: 0.1, group: 'Motion' },
      { key: 'trailLength', label: 'Trail length', type: 'range', min: 2, max: 60, step: 1, group: 'Appearance' },
      { key: 'trailOpacity', label: 'Trail opacity', type: 'range', min: 0.02, max: 0.45, step: 0.01, group: 'Appearance' },
      { key: 'fieldRotation', label: 'Field rotation', type: 'range', min: -180, max: 180, step: 1, unit: '°', group: 'Geometry' },
    ],
  },
  {
    id: 'attraction',
    name: 'Attraction',
    description: 'Forces bend particle paths around points',
    icon: 'attraction',
    mode: 'attraction',
    defaults: {
      particleCount: 700,
      forceStrength: 0.12,
      damping: 0.97,
      speed: 1.7,
      interactionRadius: 260,
      particleSize: 1.8,
      forceBalance: 0,
      attractors: 3,
      repulsors: 2,
    },
    controls: [
      ...SHARED_APPEARANCE,
      { key: 'forceStrength', label: 'Force strength', type: 'range', min: 0.02, max: 0.5, step: 0.01, group: 'Forces' },
      { key: 'damping', label: 'Damping', type: 'range', min: 0.82, max: 0.995, step: 0.005, group: 'Motion' },
      { key: 'speed', label: 'Particle speed', type: 'range', min: 0.2, max: 5, step: 0.1, group: 'Motion' },
      { key: 'interactionRadius', label: 'Interaction radius', type: 'range', min: 60, max: 500, step: 10, group: 'Forces' },
      { key: 'forceBalance', label: 'Attract / repel balance', type: 'range', min: -1, max: 1, step: 0.05, group: 'Forces' },
      { key: 'attractors', label: 'Attractors', type: 'range', min: 1, max: 6, step: 1, group: 'Forces' },
      { key: 'repulsors', label: 'Repulsors', type: 'range', min: 0, max: 6, step: 1, group: 'Forces' },
    ],
  },
  {
    id: 'orbit',
    name: 'Orbiting',
    description: 'Layered particles following orbital paths',
    icon: 'orbit',
    mode: 'orbit',
    defaults: {
      particleCount: 800,
      orbitalCenters: 3,
      angularVelocity: 1.2,
      orbitalSpacing: 22,
      direction: 'clockwise',
      orbitShape: 'elliptical',
      layers: 6,
      particleSize: 1.6,
      trailLength: 24,
      trailOpacity: 0.2,
    },
    controls: [
      ...SHARED_APPEARANCE,
      { key: 'orbitalCenters', label: 'Orbital centers', type: 'range', min: 1, max: 6, step: 1, group: 'Structure' },
      { key: 'angularVelocity', label: 'Angular velocity', type: 'range', min: 0.2, max: 3, step: 0.1, group: 'Motion' },
      { key: 'orbitalSpacing', label: 'Orbital spacing', type: 'range', min: 8, max: 60, step: 1, group: 'Structure' },
      { key: 'direction', label: 'Rotation direction', type: 'select', options: [['clockwise', 'Clockwise'], ['counter-clockwise', 'Counter-clockwise']], group: 'Motion' },
      { key: 'orbitShape', label: 'Orbit shape', type: 'select', options: [['circular', 'Circular'], ['elliptical', 'Elliptical']], group: 'Structure' },
      { key: 'layers', label: 'Orbital layers', type: 'range', min: 1, max: 12, step: 1, group: 'Structure' },
      { key: 'trailLength', label: 'Trail length', type: 'range', min: 2, max: 60, step: 1, group: 'Appearance' },
      { key: 'trailOpacity', label: 'Trail opacity', type: 'range', min: 0.02, max: 0.45, step: 0.01, group: 'Appearance' },
    ],
  },
]

export const PARTICLE_GENERATOR_BY_ID = Object.fromEntries(
  PARTICLE_GENERATORS.map((generator) => [generator.id, generator]),
)

export const DEFAULT_PARTICLE_PARAMETERS = Object.fromEntries(
  PARTICLE_GENERATORS.map(({ id, defaults }) => [id, { ...defaults }]),
)

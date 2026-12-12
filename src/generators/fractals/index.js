import { drawFractalTree } from './fractalTree.js'
import { drawRecursivePattern } from './recursivePatterns.js'

export const FRACTAL_GENERATORS = [
  {
    id: 'tree',
    name: 'Fractal Tree',
    description: 'Recursive branching with seeded variation',
    icon: 'tree',
    render: drawFractalTree,
    defaults: {
      branchingAngle: 28,
      branchLength: 0.28,
      lengthReduction: 0.72,
      depth: 9,
      branchThickness: 4,
      branchingVariation: 0.12,
      rotation: 0,
    },
    controls: [
      { key: 'branchingAngle', label: 'Branching angle', type: 'range', min: 15, max: 65, step: 1, unit: '°', group: 'Geometry' },
      { key: 'branchLength', label: 'Branch length', type: 'range', min: 0.12, max: 0.42, step: 0.01, group: 'Geometry' },
      { key: 'lengthReduction', label: 'Length reduction', type: 'range', min: 0.55, max: 0.84, step: 0.01, group: 'Structure' },
      { key: 'depth', label: 'Recursion depth', type: 'range', min: 3, max: 12, step: 1, group: 'Structure' },
      { key: 'branchThickness', label: 'Branch thickness', type: 'range', min: 0.5, max: 9, step: 0.1, group: 'Appearance' },
      { key: 'branchingVariation', label: 'Branching variation', type: 'range', min: 0, max: 0.5, step: 0.01, group: 'Advanced' },
      { key: 'rotation', label: 'Rotation', type: 'range', min: -180, max: 180, step: 1, unit: '°', group: 'Geometry' },
    ],
  },
  {
    id: 'mandelbrot',
    name: 'Mandelbrot Set',
    description: 'Escape-time rendering of the complex plane',
    icon: 'mandelbrot',
    render: null,
    defaults: {
      iterations: 100,
      zoom: 1,
      centerReal: -0.5,
      centerImag: 0,
    },
    controls: [
      { key: 'iterations', label: 'Iteration limit', type: 'range', min: 20, max: 300, step: 10, group: 'Structure' },
      { key: 'zoom', label: 'Fractal zoom', type: 'range', min: 0.5, max: 100, step: 0.5, group: 'Navigation' },
      { key: 'centerReal', label: 'Real coordinate', type: 'range', min: -2.5, max: 1.5, step: 0.01, group: 'Navigation' },
      { key: 'centerImag', label: 'Imaginary coordinate', type: 'range', min: -1.5, max: 1.5, step: 0.01, group: 'Navigation' },
    ],
  },
  {
    id: 'julia',
    name: 'Julia Set',
    description: 'Complex iteration with editable constants',
    icon: 'julia',
    render: null,
    defaults: {
      constantReal: -0.7,
      constantImag: 0.27015,
      iterations: 120,
      zoom: 1,
      centerReal: 0,
      centerImag: 0,
    },
    controls: [
      { key: 'constantReal', label: 'Julia real constant', type: 'range', min: -1.2, max: 1.2, step: 0.01, group: 'Complex constant' },
      { key: 'constantImag', label: 'Julia imaginary constant', type: 'range', min: -1.2, max: 1.2, step: 0.01, group: 'Complex constant' },
      { key: 'iterations', label: 'Iteration limit', type: 'range', min: 20, max: 300, step: 10, group: 'Structure' },
      { key: 'zoom', label: 'Fractal zoom', type: 'range', min: 0.5, max: 100, step: 0.5, group: 'Navigation' },
      { key: 'centerReal', label: 'Real coordinate', type: 'range', min: -2, max: 2, step: 0.01, group: 'Navigation' },
      { key: 'centerImag', label: 'Imaginary coordinate', type: 'range', min: -2, max: 2, step: 0.01, group: 'Navigation' },
    ],
  },
  {
    id: 'recursive',
    name: 'Recursive Forms',
    description: 'Geometric structures built by subdivision',
    icon: 'recursive',
    render: drawRecursivePattern,
    defaults: {
      variant: 'sierpinski',
      depth: 5,
      scale: 0.78,
      rotation: 0,
      lineWidth: 1.4,
      branchAngle: 26,
    },
    controls: [
      { key: 'variant', label: 'Recursive pattern', type: 'select', options: [
        ['sierpinski', 'Sierpinski triangle'],
        ['squares', 'Recursive squares'],
        ['branching', 'Branching structure'],
      ], group: 'Structure' },
      { key: 'depth', label: 'Recursion depth', type: 'range', min: 1, max: 7, step: 1, group: 'Structure' },
      { key: 'scale', label: 'Scale', type: 'range', min: 0.3, max: 0.95, step: 0.01, group: 'Geometry' },
      { key: 'rotation', label: 'Rotation', type: 'range', min: -180, max: 180, step: 1, unit: '°', group: 'Geometry' },
      { key: 'lineWidth', label: 'Line thickness', type: 'range', min: 0.5, max: 5, step: 0.1, group: 'Appearance' },
      { key: 'branchAngle', label: 'Branching angle', type: 'range', min: 10, max: 55, step: 1, unit: '°', group: 'Geometry' },
    ],
  },
]

export const FRACTAL_GENERATOR_BY_ID = Object.fromEntries(
  FRACTAL_GENERATORS.map((generator) => [generator.id, generator]),
)

export const DEFAULT_FRACTAL_PARAMETERS = Object.fromEntries(
  FRACTAL_GENERATORS.map(({ id, defaults }) => [id, { ...defaults }]),
)

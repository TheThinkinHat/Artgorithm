import assert from 'node:assert/strict'
import test from 'node:test'
import { createParticleSystem, stepParticleSystem } from './ParticleSystem.js'
import { flowFieldAngle } from './flowField.js'
import { PARTICLE_GENERATORS } from './index.js'

function makeSystem(mode, seed) {
  const generator = PARTICLE_GENERATORS.find((item) => item.mode === mode)
  return createParticleSystem({
    mode,
    width: 640,
    height: 420,
    parameters: { ...generator.defaults, particleCount: 120 },
    seed,
  })
}

test('particle initialization is seeded and independent systems match', () => {
  const first = makeSystem('flow-field', 2345)
  const repeat = makeSystem('flow-field', 2345)
  const alternate = makeSystem('flow-field', 2346)

  assert.deepEqual(first.particles, repeat.particles)
  assert.deepEqual(first.trailX, repeat.trailX)
  assert.notDeepEqual(first.particles, alternate.particles)
  assert.notEqual(flowFieldAngle(80, 140, 0, PARTICLE_GENERATORS[0].defaults),
    flowFieldAngle(80, 140, 1000, PARTICLE_GENERATORS[0].defaults))
})

test('flow-field particles move while remaining inside canvas bounds', () => {
  const system = makeSystem('flow-field', 42)
  const startingPositions = system.particles.map(({ x, y }) => [x, y])

  for (let frame = 0; frame < 60; frame += 1) {
    stepParticleSystem(system, PARTICLE_GENERATORS[0].defaults, 1)
  }

  assert.notDeepEqual(system.particles.map(({ x, y }) => [x, y]), startingPositions)
  assert.ok(system.particles.every(({ x, y }) =>
    Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x < 640 && y >= 0 && y < 420,
  ))
})

test('flow-field pointer interaction changes particle velocity by force mode', () => {
  const generator = PARTICLE_GENERATORS.find(({ mode }) => mode === 'flow-field')
  const attractSystem = makeSystem('flow-field', 42)
  const repelSystem = makeSystem('flow-field', 42)
  const pointer = { x: 320, y: 210 }

  for (let frame = 0; frame < 30; frame += 1) {
    stepParticleSystem(attractSystem, generator.defaults, 1, pointer, 'attract')
    stepParticleSystem(repelSystem, generator.defaults, 1, pointer, 'repel')
  }

  assert.notDeepEqual(
    attractSystem.particles.map(({ vx, vy }) => [vx, vy]),
    repelSystem.particles.map(({ vx, vy }) => [vx, vy]),
  )
})

test('attraction and repulsion forces keep particle speeds bounded', () => {
  const generator = PARTICLE_GENERATORS.find(({ mode }) => mode === 'attraction')
  const system = makeSystem('attraction', 17)
  const parameters = { ...generator.defaults, forceStrength: 0.5 }

  for (let frame = 0; frame < 120; frame += 1) {
    stepParticleSystem(system, parameters, 1, { x: 320, y: 210 }, 'repel')
  }

  assert.ok(system.particles.every(({ x, y, vx, vy }) =>
    [x, y, vx, vy].every(Number.isFinite)
      && Math.hypot(vx, vy) <= parameters.speed * 2.5 + 1e-8,
  ))
  assert.ok(system.forcePoints.some(({ kind }) => kind === 'attract'))
  assert.ok(system.forcePoints.some(({ kind }) => kind === 'repel'))
})

test('orbiting particles follow changing angular positions', () => {
  const generator = PARTICLE_GENERATORS.find(({ mode }) => mode === 'orbit')
  const system = makeSystem('orbit', 71)
  const start = system.particles.map(({ x, y }) => [x, y])

  stepParticleSystem(system, generator.defaults, 1)
  assert.notDeepEqual(system.particles.map(({ x, y }) => [x, y]), start)
  assert.ok(system.particles.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y)))
})

test('particle modes expose valid parameter defaults and selectable options', () => {
  for (const generator of PARTICLE_GENERATORS) {
    for (const control of generator.controls) {
      assert.ok(control.label)
      assert.ok(control.group)
      if (control.type === 'range') {
        assert.ok(generator.defaults[control.key] >= control.min)
        assert.ok(generator.defaults[control.key] <= control.max)
        assert.ok(control.step > 0)
      } else {
        assert.ok(control.options.some(([option]) => option === generator.defaults[control.key]))
      }
    }
  }
})

import { createColorResolver } from '../../engine/colors.js'
import { createSeededRandom } from '../../utils/random.js'
import { createParticle, MAX_TRAIL_LENGTH, recordParticlePosition } from './Particle.js'
import { updateAttractedParticle } from './attraction.js'
import { updateFlowFieldParticle } from './flowField.js'

function createForcePoints(random, width, height, count, kind, phase) {
  const points = []
  for (let index = 0; index < count; index += 1) {
    const angle = phase + index / Math.max(1, count) * Math.PI * 2
    const radiusX = width * (0.16 + random() * 0.14)
    const radiusY = height * (0.13 + random() * 0.13)
    points.push({
      x: width / 2 + Math.cos(angle) * radiusX,
      y: height / 2 + Math.sin(angle) * radiusY,
      kind,
    })
  }
  return points
}

export function createParticleSystem({ mode, width, height, parameters, seed }) {
  const random = createSeededRandom(seed)
  const count = parameters.particleCount
  const particles = Array.from({ length: count }, (_, index) =>
    createParticle(random, width, height, index, count, mode, parameters),
  )
  const forcePoints = mode === 'attraction'
    ? [
      ...createForcePoints(random, width, height, parameters.attractors, 'attract', 0),
      ...createForcePoints(random, width, height, parameters.repulsors, 'repel', Math.PI / 4),
    ]
    : []
  const trailX = new Float32Array(count * MAX_TRAIL_LENGTH)
  const trailY = new Float32Array(count * MAX_TRAIL_LENGTH)
  const system = {
    mode,
    width,
    height,
    particles,
    forcePoints,
    trailX,
    trailY,
    trailHead: 0,
    trailCount: 1,
    time: 0,
    emptyCoordinates: {},
  }

  particles.forEach((particle, index) => recordParticlePosition(system, index, particle.x, particle.y))
  return system
}

export function addInteractiveForce(system, x, y, kind) {
  if (!system || system.mode !== 'attraction') return
  system.forcePoints.push({ x, y, kind })
  if (system.forcePoints.length > 10) system.forcePoints.shift()
}

export function clearParticleTrails(system) {
  if (!system) return
  system.trailHead = 0
  system.trailCount = 1
  system.particles.forEach((particle, index) =>
    recordParticlePosition(system, index, particle.x, particle.y),
  )
}

export function stepParticleSystem(system, parameters, delta, pointer = null, pointerMode = 'none') {
  system.time += delta * 16.67
  const nextTrailHead = (system.trailHead + 1) % MAX_TRAIL_LENGTH
  system.trailHead = nextTrailHead
  system.trailCount = Math.min(MAX_TRAIL_LENGTH, system.trailCount + 1)

  if (system.mode === 'orbit') {
    const centerCount = parameters.orbitalCenters
    const centers = Math.max(1, centerCount)
    for (let index = 0; index < system.particles.length; index += 1) {
      const particle = system.particles[index]
      const centerIndex = particle.orbitCenter % centers
      const layer = Math.floor(index / centers) % parameters.layers
      particle.orbitRadius = 24 + layer * parameters.orbitalSpacing
        + Math.floor(index / (centers * parameters.layers)) * parameters.orbitalSpacing * 0.18
      const angle = particle.phase + system.time * 0.001 * parameters.angularVelocity
        * (parameters.direction === 'counter-clockwise' ? -1 : 1)
      const centerAngle = centerIndex / centers * Math.PI * 2
      const centerX = system.width * 0.5 + Math.cos(centerAngle) * system.width * 0.15
      const centerY = system.height * 0.5 + Math.sin(centerAngle) * system.height * 0.12
      particle.x = centerX + Math.cos(angle) * particle.orbitRadius
      const aspect = parameters.orbitShape === 'elliptical' ? particle.orbitAspect : 1
      particle.y = centerY + Math.sin(angle) * particle.orbitRadius * aspect
      recordParticlePosition(system, index, particle.x, particle.y)
    }
    return
  }

  for (let index = 0; index < system.particles.length; index += 1) {
    const particle = system.particles[index]
    if (system.mode === 'flow-field') {
      updateFlowFieldParticle(
        particle,
        parameters,
        system.width,
        system.height,
        system.time,
        delta,
      )
      if (pointer && pointerMode !== 'none') {
        const dx = pointer.x - particle.x
        const dy = pointer.y - particle.y
        const distance = Math.max(1, Math.hypot(dx, dy))
        const radius = Math.min(system.width, system.height) * 0.45
        if (distance < radius) {
          const direction = pointerMode === 'attract' ? 1 : -1
          const influence = (1 - distance / radius) * parameters.speed * 0.12 * delta * direction
          particle.vx += dx / distance * influence
          particle.vy += dy / distance * influence
        }
      }
    } else {
      updateAttractedParticle(
        particle,
        system.forcePoints,
        parameters,
        system.width,
        system.height,
        delta,
        pointer,
        pointerMode,
      )
    }
    recordParticlePosition(system, index, particle.x, particle.y)
  }
}

function rgbaFromHex(color, alpha) {
  const channels = [
    Number.parseInt(color.slice(1, 3), 16),
    Number.parseInt(color.slice(3, 5), 16),
    Number.parseInt(color.slice(5, 7), 16),
  ]
  return `rgba(${channels[0]}, ${channels[1]}, ${channels[2]}, ${alpha})`
}

export function drawParticleSystem(context, system, parameters, colors, background) {
  const fadeAlpha = Math.min(0.72, Math.max(0.22, 0.44 - parameters.trailOpacity * 0.36))
  if (background) {
    context.fillStyle = rgbaFromHex(background, fadeAlpha)
    context.fillRect(0, 0, system.width, system.height)
  }
  if (system.colorConfig !== colors || system.colorContext !== context) {
    system.colorConfig = colors
    system.colorContext = context
    system.colorAt = createColorResolver(context, colors, system.width, system.height)
  }
  const colorAt = system.colorAt
  const trailLength = Math.max(1, Math.min(MAX_TRAIL_LENGTH, parameters.trailLength || 1))

  for (let index = 0; index < system.particles.length; index += 1) {
    const particle = system.particles[index]
    const color = colorAt(
      particle.progress,
      particle.progress,
      'line',
      system.emptyCoordinates,
    )
    const sampleCount = Math.min(system.trailCount, trailLength)

    context.beginPath()
    let previousX = 0
    let previousY = 0
    for (let point = 0; point < sampleCount; point += 1) {
      const trailPosition = (
        system.trailHead - (sampleCount - 1 - point) + MAX_TRAIL_LENGTH
      ) % MAX_TRAIL_LENGTH
      const trailIndex = index * MAX_TRAIL_LENGTH + trailPosition
      const x = system.trailX[trailIndex]
      const y = system.trailY[trailIndex]
      const crossesWrap = point > 0
        && (Math.abs(x - previousX) > system.width / 2 || Math.abs(y - previousY) > system.height / 2)
      if (point === 0 || crossesWrap) context.moveTo(x, y)
      else context.lineTo(x, y)
      previousX = x
      previousY = y
    }
    context.strokeStyle = color
    context.lineWidth = Math.max(0.6, parameters.particleSize)
    context.stroke()

    context.fillStyle = color
    context.beginPath()
    context.arc(particle.x, particle.y, parameters.particleSize, 0, Math.PI * 2)
    context.fill()
  }

  if (system.mode === 'attraction') {
    for (const point of system.forcePoints) {
      context.beginPath()
      context.arc(point.x, point.y, 5, 0, Math.PI * 2)
      context.fillStyle = point.kind === 'attract' ? '#85e3b2' : '#f08c9b'
      context.fill()
    }
  }
}

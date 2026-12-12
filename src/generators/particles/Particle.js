export const MAX_TRAIL_LENGTH = 60

export function createParticle(random, width, height, index, count, mode, parameters) {
  const phase = random() * Math.PI * 2
  const particle = {
    x: random() * width,
    y: random() * height,
    vx: (random() - 0.5) * 1.5,
    vy: (random() - 0.5) * 1.5,
    phase,
    progress: count <= 1 ? 0 : index / (count - 1),
    size: parameters.particleSize,
    orbitCenter: 0,
    orbitRadius: 0,
    orbitAspect: 1,
  }

  if (mode === 'orbit') {
    const centerCount = parameters.orbitalCenters
    const perCenter = Math.ceil(count / centerCount)
    const layer = Math.floor(index / centerCount) % parameters.layers
    particle.orbitCenter = index % centerCount
    particle.orbitRadius = 24 + layer * parameters.orbitalSpacing
      + Math.floor(index / (centerCount * parameters.layers)) * parameters.orbitalSpacing * 0.18
    particle.orbitAspect = 0.45 + random() * 0.45
    particle.phase += (index % perCenter) / perCenter * Math.PI * 2
    const centerAngle = particle.orbitCenter / centerCount * Math.PI * 2
    const centerX = width * 0.5 + Math.cos(centerAngle) * width * 0.15
    const centerY = height * 0.5 + Math.sin(centerAngle) * height * 0.12
    const aspect = parameters.orbitShape === 'elliptical' ? particle.orbitAspect : 1
    particle.x = centerX + Math.cos(particle.phase) * particle.orbitRadius
    particle.y = centerY + Math.sin(particle.phase) * particle.orbitRadius * aspect
  }

  return particle
}

export function recordParticlePosition(system, index, x, y) {
  const trailIndex = index * MAX_TRAIL_LENGTH + system.trailHead
  system.trailX[trailIndex] = x
  system.trailY[trailIndex] = y
}

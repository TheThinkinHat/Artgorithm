function forceScale(particle, point, strength, radius) {
  const dx = point.x - particle.x
  const dy = point.y - particle.y
  const distance = Math.max(12, Math.hypot(dx, dy))
  if (distance >= radius) return 0

  return strength * (1 - distance / radius) / distance
}

export function updateAttractedParticle(
  particle,
  forcePoints,
  parameters,
  width,
  height,
  delta,
  pointer,
  pointerMode,
) {
  let accelerationX = 0
  let accelerationY = 0
  const attraction = (1 + parameters.forceBalance) * 0.5
  const repulsion = (1 - parameters.forceBalance) * 0.5

  for (const point of forcePoints) {
    const multiplier = point.kind === 'attract' ? attraction : -repulsion
    const scale = forceScale(
      particle,
      point,
      parameters.forceStrength * multiplier * 18,
      parameters.interactionRadius,
    )
    accelerationX += (point.x - particle.x) * scale
    accelerationY += (point.y - particle.y) * scale
  }

  if (pointer && pointerMode !== 'none') {
    const multiplier = pointerMode === 'attract' ? 1 : -1
    const scale = forceScale(
      particle,
      pointer,
      parameters.forceStrength * 22 * multiplier,
      parameters.interactionRadius,
    )
    accelerationX += (pointer.x - particle.x) * scale
    accelerationY += (pointer.y - particle.y) * scale
  }

  const deltaSquared = delta * delta
  particle.vx = (particle.vx + accelerationX * deltaSquared) * parameters.damping
  particle.vy = (particle.vy + accelerationY * deltaSquared) * parameters.damping
  const maxSpeed = parameters.speed * 2.5
  const speed = Math.hypot(particle.vx, particle.vy)

  if (speed > maxSpeed) {
    particle.vx = particle.vx / speed * maxSpeed
    particle.vy = particle.vy / speed * maxSpeed
  }

  particle.x += particle.vx * delta
  particle.y += particle.vy * delta

  if (particle.x < 0) particle.x += width
  else if (particle.x >= width) particle.x -= width
  if (particle.y < 0) particle.y += height
  else if (particle.y >= height) particle.y -= height
}

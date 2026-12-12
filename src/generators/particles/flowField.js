export function flowFieldAngle(x, y, time, parameters) {
  const frequency = parameters.fieldScale * parameters.noiseFrequency
  const radians = parameters.fieldRotation * Math.PI / 180
  const rotatedX = x * Math.cos(radians) - y * Math.sin(radians)
  const rotatedY = x * Math.sin(radians) + y * Math.cos(radians)
  const phase = time * 0.00035
  const broadWave = Math.sin(rotatedX * frequency + Math.sin(rotatedY * frequency * 0.72 + phase))
  const crossWave = Math.cos(rotatedY * frequency * 0.83 - rotatedX * frequency * 0.48 - phase)

  return (broadWave + crossWave * 0.62) * Math.PI + radians
}

export function updateFlowFieldParticle(particle, parameters, width, height, time, delta) {
  const angle = flowFieldAngle(particle.x, particle.y, time, parameters)
  const turn = Math.min(1, parameters.fieldStrength * 0.09 * delta)
  const targetX = Math.cos(angle) * parameters.speed
  const targetY = Math.sin(angle) * parameters.speed

  particle.vx += (targetX - particle.vx) * turn
  particle.vy += (targetY - particle.vy) * turn
  particle.x += particle.vx * delta
  particle.y += particle.vy * delta

  if (particle.x < 0) particle.x += width
  else if (particle.x >= width) particle.x -= width
  if (particle.y < 0) particle.y += height
  else if (particle.y >= height) particle.y -= height
}

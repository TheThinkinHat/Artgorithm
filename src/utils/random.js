function hashSeed(seed) {
  const text = String(seed)
  let hash = 2166136261

  for (let index = 0; index < text.length; index += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(index), 16777619)
  }

  return hash >>> 0
}

export function createRandomSeed() {
  const values = new Uint32Array(1)
  const cryptoApi = globalThis.crypto
  if (cryptoApi?.getRandomValues) {
    cryptoApi.getRandomValues(values)
    return values[0]
  }

  return (Date.now() ^ Math.floor(performance.now() * 1000)) >>> 0
}

export function createSeededRandom(seed) {
  let state = hashSeed(seed)

  return function nextRandom() {
    state = (state + 0x6d2b79f5) | 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

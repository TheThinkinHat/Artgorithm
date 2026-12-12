export const PARTICLE_SLIDER_RESET_DELAY = 140

export function createParticleResetScheduler(onReset, {
  setTimer = setTimeout,
  clearTimer = clearTimeout,
} = {}) {
  let timer = null

  function cancel() {
    if (timer !== null) {
      clearTimer(timer)
      timer = null
    }
  }

  function schedule(immediate = false) {
    cancel()
    timer = setTimer(() => {
      timer = null
      onReset()
    }, immediate ? 0 : PARTICLE_SLIDER_RESET_DELAY)
  }

  return {
    begin() {
      cancel()
    },
    end(immediate = false) {
      schedule(immediate)
    },
    reset(immediate = true) {
      schedule(immediate)
    },
    dispose() {
      cancel()
    },
  }
}

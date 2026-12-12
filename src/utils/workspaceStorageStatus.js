let currentMessage = ''
const listeners = new Set()

export function getWorkspaceStorageStatus() {
  return currentMessage
}

export function subscribeToWorkspaceStorageStatus(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function publishWorkspaceStorageStatus(message) {
  if (message === currentMessage) return
  currentMessage = message
  listeners.forEach((listener) => listener())
}

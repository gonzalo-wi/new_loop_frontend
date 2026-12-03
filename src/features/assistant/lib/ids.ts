// crypto.randomUUID only exists in secure contexts, and the panel is served over plain http on the
// LAN; getRandomValues works everywhere. The output fits the host's [A-Za-z0-9_-]{1,64} rule.
export function newId(): string {
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

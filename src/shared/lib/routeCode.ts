/** Orders route codes reading their numbers: "RTO 2" before "RTO 10", "9" before "10". */
export function compareRouteCodes(a: string, b: string): number {
  return a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' })
}

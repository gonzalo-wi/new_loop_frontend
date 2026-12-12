const HOURS_PER_DAY = 24

export const pad2 = (n: number) => String(n).padStart(2, '0')

/** The hour 0..23 as the range it covers: 18 → "18:00 a 19:00", 23 → "23:00 a 00:00". */
export function hourRange(hour: number): string {
  return `${pad2(hour)}:00 a ${pad2((hour + 1) % HOURS_PER_DAY)}:00`
}

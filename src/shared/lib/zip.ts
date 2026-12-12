// Minimal ZIP writer: STORE only (no compression), enough to build an .xlsx without a dependency.

export type ZipEntry = { name: string; data: Uint8Array }

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c >>> 0
  }
  return table
})()

export function crc32(data: Uint8Array): number {
  let crc = 0xffffffff
  for (let i = 0; i < data.length; i++) crc = CRC_TABLE[(crc ^ data[i]) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

// A fixed timestamp keeps the output deterministic: 2024-01-01 00:00:00 in DOS format.
const DOS_TIME = 0
const DOS_DATE = ((2024 - 1980) << 9) | (1 << 5) | 1
const UTF8_FLAG = 0x0800
const VERSION = 20
const LOCAL_SIGNATURE = 0x04034b50
const CENTRAL_SIGNATURE = 0x02014b50
const END_SIGNATURE = 0x06054b50
const LOCAL_HEADER_SIZE = 30
const CENTRAL_HEADER_SIZE = 46
const END_RECORD_SIZE = 22

export function zipStore(entries: ZipEntry[]): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder()
  const named = entries.map((e) => ({ ...e, nameBytes: encoder.encode(e.name), crc: crc32(e.data) }))
  const localSize = named.reduce((sum, e) => sum + LOCAL_HEADER_SIZE + e.nameBytes.length + e.data.length, 0)
  const centralSize = named.reduce((sum, e) => sum + CENTRAL_HEADER_SIZE + e.nameBytes.length, 0)
  const out = new Uint8Array(localSize + centralSize + END_RECORD_SIZE)
  const view = new DataView(out.buffer)

  let pos = 0
  const offsets: number[] = []
  for (const e of named) {
    offsets.push(pos)
    view.setUint32(pos, LOCAL_SIGNATURE, true)
    view.setUint16(pos + 4, VERSION, true)
    view.setUint16(pos + 6, UTF8_FLAG, true)
    view.setUint16(pos + 8, 0, true) // STORE
    view.setUint16(pos + 10, DOS_TIME, true)
    view.setUint16(pos + 12, DOS_DATE, true)
    view.setUint32(pos + 14, e.crc, true)
    view.setUint32(pos + 18, e.data.length, true)
    view.setUint32(pos + 22, e.data.length, true)
    view.setUint16(pos + 26, e.nameBytes.length, true)
    view.setUint16(pos + 28, 0, true)
    out.set(e.nameBytes, pos + LOCAL_HEADER_SIZE)
    out.set(e.data, pos + LOCAL_HEADER_SIZE + e.nameBytes.length)
    pos += LOCAL_HEADER_SIZE + e.nameBytes.length + e.data.length
  }

  const centralStart = pos
  named.forEach((e, i) => {
    view.setUint32(pos, CENTRAL_SIGNATURE, true)
    view.setUint16(pos + 4, VERSION, true) // made by
    view.setUint16(pos + 6, VERSION, true) // needed to extract
    view.setUint16(pos + 8, UTF8_FLAG, true)
    view.setUint16(pos + 10, 0, true)
    view.setUint16(pos + 12, DOS_TIME, true)
    view.setUint16(pos + 14, DOS_DATE, true)
    view.setUint32(pos + 16, e.crc, true)
    view.setUint32(pos + 20, e.data.length, true)
    view.setUint32(pos + 24, e.data.length, true)
    view.setUint16(pos + 28, e.nameBytes.length, true)
    // extra, comment, disk number, internal and external attributes stay 0
    view.setUint32(pos + 42, offsets[i], true)
    out.set(e.nameBytes, pos + CENTRAL_HEADER_SIZE)
    pos += CENTRAL_HEADER_SIZE + e.nameBytes.length
  })

  view.setUint32(pos, END_SIGNATURE, true)
  view.setUint16(pos + 8, named.length, true)
  view.setUint16(pos + 10, named.length, true)
  view.setUint32(pos + 12, pos - centralStart, true)
  view.setUint32(pos + 16, centralStart, true)
  return out
}

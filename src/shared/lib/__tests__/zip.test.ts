import { describe, expect, it } from 'vitest'
import { crc32, zipStore } from '../zip'

const enc = new TextEncoder()

describe('crc32', () => {
  it('matches the standard check value', () => {
    expect(crc32(enc.encode('123456789'))).toBe(0xcbf43926)
  })
  it('is 0 for empty input', () => {
    expect(crc32(new Uint8Array())).toBe(0)
  })
  it('matches another known vector', () => {
    expect(crc32(enc.encode('The quick brown fox jumps over the lazy dog'))).toBe(0x414fa339)
  })
})

describe('zipStore', () => {
  const files = [
    { name: 'a.txt', data: enc.encode('hello') },
    { name: 'dir/b.xml', data: enc.encode('<x>ñ</x>') },
  ]
  const zip = zipStore(files)
  const view = new DataView(zip.buffer, zip.byteOffset, zip.byteLength)

  it('ends with an end-of-central-directory record that counts both entries', () => {
    const end = zip.length - 22
    expect(view.getUint32(end, true)).toBe(0x06054b50)
    expect(view.getUint16(end + 8, true)).toBe(2)
    expect(view.getUint16(end + 10, true)).toBe(2)
    expect(view.getUint32(end + 12, true) + view.getUint32(end + 16, true)).toBe(end)
  })

  it('has central directory entries pointing at valid local headers with stored data', () => {
    const end = zip.length - 22
    let cd = view.getUint32(end + 16, true)
    files.forEach((file) => {
      expect(view.getUint32(cd, true)).toBe(0x02014b50)
      expect(view.getUint16(cd + 10, true)).toBe(0) // STORE
      expect(view.getUint32(cd + 16, true)).toBe(crc32(file.data))
      expect(view.getUint32(cd + 20, true)).toBe(file.data.length)
      expect(view.getUint32(cd + 24, true)).toBe(file.data.length)
      const nameLen = view.getUint16(cd + 28, true)
      const offset = view.getUint32(cd + 42, true)
      expect(new TextDecoder().decode(zip.subarray(cd + 46, cd + 46 + nameLen))).toBe(file.name)

      expect(view.getUint32(offset, true)).toBe(0x04034b50)
      expect(view.getUint32(offset + 14, true)).toBe(crc32(file.data))
      const localNameLen = view.getUint16(offset + 26, true)
      const extraLen = view.getUint16(offset + 28, true)
      const start = offset + 30 + localNameLen + extraLen
      expect(zip.subarray(start, start + file.data.length)).toEqual(file.data)
      cd += 46 + nameLen
    })
    expect(cd).toBe(end)
  })

  it('writes a valid DOS date (not zero) and is deterministic', () => {
    expect(view.getUint16(12, true)).not.toBe(0)
    expect(zipStore(files)).toEqual(zip)
  })
})

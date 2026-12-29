// Opens a ZIP (also one inside a program that unpacks itself) in the browser, and what Microsoft squeezed inside it.
import { expand, opened } from './expand.js'

export async function unzip(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength),
    files = []
  let end = b.length - 22
  while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw Error('not a package')
  const size = v.getUint32(end + 12, true),
    said = v.getUint32(end + 16, true),
    start = end - size,
    shift = start - said // the program in front moves everything
  for (let p = start, n = v.getUint16(end + 10, true); n--;) {
    const method = v.getUint16(p + 10, true),
      time = v.getUint16(p + 12, true),
      day = v.getUint16(p + 14, true),
      packed = v.getUint32(p + 20, true),
      nl = v.getUint16(p + 28, true),
      xl = v.getUint16(p + 30, true),
      cl = v.getUint16(p + 32, true)
    const name = String.fromCharCode(...b.subarray(p + 46, p + 46 + nl))
    let at = v.getUint32(p + 42, true)
    if (v.getUint32(at, true) !== 0x04034b50) at += shift
    p += 46 + nl + xl + cl
    if (name.endsWith('/')) continue
    const from = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true),
      raw = b.subarray(from, from + packed)
    let data =
      method === 0
        ? raw.slice()
        : method === 8
          ? new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())
          : null
    if (!data) throw Error(name + ' is packed in a way of 1989')
    const date = new Date(1980 + (day >> 9), ((day >> 5) & 15) - 1, day & 31, time >> 11, (time >> 5) & 63, (time & 31) * 2),
      x = expand(data)
    files.push({ path: (x ? opened(name, x) : name).toUpperCase().replaceAll('\\', '/'), data: x ? x.data : data, date })
  }
  return files
}

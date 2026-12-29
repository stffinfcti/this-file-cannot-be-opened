// Microsoft's own squeezed files of 1990 (names ending in $ or _): COMPRESS, two formats, both a small sliding window.
export function expand(b) {
  const sig = String.fromCharCode(...b.slice(0, 8)),
    u16 = o => b[o] | (b[o + 1] << 8)
  let at,
    size,
    last = '',
    name = ''
  if (sig === 'SZDD\x88\xf0\x27\x33') {
    last = String.fromCharCode(b[9])
    size = u16(10) + u16(12) * 65536
    at = 14
  } else if (sig === 'SZ \x88\xf0\x27\x33\xd1') {
    size = u16(8) + u16(10) * 65536
    at = 12
  } else if (sig.startsWith('KWAJ')) {
    const method = u16(8),
      flags = u16(12)
    let h = 14
    if (method !== 2 && method !== 0) throw Error('KWAJ method ' + method)
    const word = () => {
      let t = ''
      while (b[h]) t += String.fromCharCode(b[h++])
      h++
      return t
    }
    at = u16(10)
    if (flags & 1) {
      size = u16(h) + u16(h + 2) * 65536
      h += 4
    }
    if (flags & 2) h += 2
    if (flags & 4) h += 2 + u16(h)
    if (flags & 8) name = word()
    if (flags & 16) name += '.' + word()
    if (method === 0) return { data: b.slice(at), name }
    size ??= 1 << 24
  } else return null
  const out = new Uint8Array(size),
    win = new Uint8Array(4096).fill(32)
  let n = 0,
    i = sig.startsWith('SZDD') ? 4096 - 16 : 4096 - 18
  while (at < b.length && n < size) {
    const plain = b[at++]
    for (let k = 0; k < 8 && n < size && at < b.length; k++) {
      if ((plain >> k) & 1) {
        win[i] = out[n++] = b[at++]
        i = (i + 1) & 4095
        continue
      }
      let from = b[at++],
        len = b[at++]
      from |= (len & 0xf0) << 4
      for (len = (len & 15) + 3; len-- && n < size; from = (from + 1) & 4095, i = (i + 1) & 4095) win[i] = out[n++] = win[from]
    }
  }
  return { data: out.slice(0, n), last, name }
}

// the name a squeezed file has after it is opened
export const opened = (path, x) =>
  x.name ? path.replace(/[^/\\]+$/, x.name) : x.last && x.last !== '\0' ? path.slice(0, -1) + x.last : path

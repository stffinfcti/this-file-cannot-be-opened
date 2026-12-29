import zlib from 'node:zlib'
const T = Uint32Array.from({ length: 256 }, (_, n) => {
    for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1
    return n >>> 0
  }),
  crc = b => {
    let c = ~0
    for (const x of b) c = T[(c ^ x) & 255] ^ (c >>> 8)
    return ~c >>> 0
  }
const chunk = (t, d) => {
  const b = Buffer.concat([Buffer.from(t), d]),
    l = Buffer.alloc(4),
    e = Buffer.alloc(4)
  l.writeUInt32BE(d.length)
  e.writeUInt32BE(crc(b))
  return Buffer.concat([l, b, e])
}
export function png(p) {
  // {w,h,data RGBA} to a PNG
  const raw = Buffer.alloc((p.w * 3 + 1) * p.h)
  for (let y = 0, o = 0; y < p.h; y++) {
    raw[o++] = 0
    for (let x = 0, i = y * p.w * 4; x < p.w; x++, i += 4) {
      raw[o++] = p.data[i]
      raw[o++] = p.data[i + 1]
      raw[o++] = p.data[i + 2]
    }
  }
  const H = Buffer.alloc(13)
  H.writeUInt32BE(p.w, 0)
  H.writeUInt32BE(p.h, 4)
  H[8] = 8
  H[9] = 2
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', H),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

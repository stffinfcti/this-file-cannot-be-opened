// Writes FAT disks from plain files. Runs in Node and in the browser.
const u16 = (b, o, v) => {
    b[o] = v & 255
    b[o + 1] = (v >> 8) & 255
  },
  u32 = (b, o, v) => {
    u16(b, o, v & 65535)
    u16(b, o + 2, v >>> 16)
  }
const enc = s => Uint8Array.from(s, c => c.charCodeAt(0) & 255)
export function short(name) {
  // 8.3, upper case
  name = name.toUpperCase().split(/[\\/]/).pop()
  const i = name.lastIndexOf('.')
  let a = i > 0 ? name.slice(0, i) : name,
    b = i > 0 ? name.slice(i + 1) : ''
  const ok = s => s.replace(/[^A-Z0-9!#$%&'()\-@^_`{}~]/g, '_')
  return [ok(a).slice(0, 8) || 'FILE', ok(b).slice(0, 3)]
}
function dosTime(d) {
  return [
    (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1),
    ((Math.max(1980, d.getFullYear()) - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate(),
  ]
}
// files: [{path:'WORD/WORD.EXE', data:Uint8Array, date?:Date}]
function volume(files, { sectors, perCluster, rootEntries, fatSectors, bits, media, spt, heads, hidden, drive, label }) {
  const img = new Uint8Array(sectors * 512),
    B = img
  B.set([0xeb, 0x3c, 0x90])
  B.set(enc('MSDOS5.0'), 3)
  u16(B, 11, 512)
  B[13] = perCluster
  u16(B, 14, 1)
  B[16] = 2
  u16(B, 17, rootEntries)
  if (sectors < 65536) u16(B, 19, sectors)
  else u32(B, 32, sectors)
  B[21] = media
  u16(B, 22, fatSectors)
  u16(B, 24, spt)
  u16(B, 26, heads)
  u32(B, 28, hidden)
  B[36] = drive
  B[38] = 0x29
  u32(B, 39, 0x19911991)
  B.set(enc((label + '           ').slice(0, 11)), 43)
  B.set(enc(bits == 12 ? 'FAT12   ' : 'FAT16   '), 54)
  B[510] = 0x55
  B[511] = 0xaa
  const fat1 = 512,
    rootAt = 512 * (1 + 2 * fatSectors),
    dataAt = rootAt + rootEntries * 32,
    csize = perCluster * 512
  const total = Math.floor((sectors * 512 - dataAt) / csize) + 2
  const fat = new Uint16Array(total)
  fat[0] = bits == 12 ? 0xf00 | media : 0xff00 | media
  fat[1] = bits == 12 ? 0xfff : 0xffff
  let next = 2
  const END = bits == 12 ? 0xfff : 0xffff
  function put(data) {
    if (!data.length) return 0
    const n = Math.ceil(data.length / csize)
    if (next + n > total) throw Error('disk full')
    const first = next
    for (let i = 0; i < n; i++) {
      fat[next] = i == n - 1 ? END : next + 1
      next++
    }
    img.set(data, dataAt + (first - 2) * csize)
    return first
  }
  const tree = { dirs: {}, files: [] }
  for (const f of files) {
    const p = f.path.split(/[\\/]/)
    let t = tree
    for (const d of p.slice(0, -1)) {
      const k = short(d).join('.')
      t = t.dirs[k] ??= { name: d, dirs: {}, files: [] }
    }
    t.files.push({ ...f, name: p.at(-1) })
  }
  const entry = (name, ext, attr, cl, size, date) => {
    const e = new Uint8Array(32)
    e.set(enc((name + '        ').slice(0, 8) + (ext + '   ').slice(0, 3)))
    e[11] = attr
    const [t, d] = dosTime(date || new Date(1991, 4, 6, 12))
    u16(e, 22, t)
    u16(e, 24, d)
    u16(e, 26, cl)
    u32(e, 28, size)
    return e
  }
  function dir(t, self, parent) {
    const es = []
    if (self !== null) {
      es.push(entry('.', '', 16, self, 0), entry('..', '', 16, parent, 0))
    } else es.push(entry(label.slice(0, 8), label.slice(8), 8, 0, 0))
    for (const f of t.files) {
      const [a, b] = short(f.name)
      es.push(entry(a, b, 32, put(f.data), f.data.length, f.date))
    }
    for (const k in t.dirs) {
      const s = t.dirs[k]
      const count = 2 + s.files.length + Object.keys(s.dirs).length
      const n = Math.ceil((count * 32) / csize)
      const first = next
      for (let i = 0; i < n; i++) {
        fat[next] = i == n - 1 ? END : next + 1
        next++
      }
      const bytes = dir(s, first, self || 0)
      img.set(bytes, dataAt + (first - 2) * csize)
      const [a, b] = short(s.name)
      es.push(entry(a, b, 16, first, 0))
    }
    const out = new Uint8Array(es.length * 32)
    es.forEach((e, i) => out.set(e, i * 32))
    return out
  }
  const root = dir(tree, null, 0)
  if (root.length > rootEntries * 32) throw Error('too many files in the root')
  img.set(root, rootAt)
  for (let c = 0; c < 2; c++) {
    const o = fat1 + c * fatSectors * 512
    for (let i = 0; i < total; i++) {
      if (bits == 16) u16(img, o + i * 2, fat[i])
      else {
        const p = o + ((i * 3) >> 1)
        if (i & 1) {
          img[p] = (img[p] & 15) | ((fat[i] & 15) << 4)
          img[p + 1] = fat[i] >> 4
        } else {
          img[p] = fat[i] & 255
          img[p + 1] = (img[p + 1] & 0xf0) | (fat[i] >> 8)
        }
      }
    }
  }
  return img
}
export const MBR = Uint8Array.from([
  0xfa, 0x31, 0xc0, 0x8e, 0xd0, 0xbc, 0, 0x7c, 0x8e, 0xd8, 0x8e, 0xc0, 0xfb, 0xfc, 0xbe, 0, 0x7c, 0xbf, 0, 6, 0xb9, 0, 1, 0xf3, 0xa5, 0xea,
  0x1e, 6, 0, 0, 0xbe, 0x40, 6, 0xb4, 0x42, 0xcd, 0x13, 0x72, 8, 0xbe, 0xbe, 7, 0xea, 0, 0x7c, 0, 0, 0xeb, 0xfe,
])
export const floppy = (files, label = 'DISK') =>
  volume(files, {
    sectors: 2880,
    perCluster: 1,
    rootEntries: 224,
    fatSectors: 9,
    bits: 12,
    media: 0xf0,
    spt: 18,
    heads: 2,
    hidden: 0,
    drive: 0,
    label,
  })
// BOOTCODE: the sector the free DOS writes itself, kept once (dos/bootsector.bin)
export function harddisk(files, mb = 20, label = 'DISK', boot = null) {
  const spt = 63,
    heads = 16,
    cyl = Math.floor((mb * 2048) / (spt * heads)),
    all = cyl * spt * heads,
    sectors = all - spt,
    perCluster = 4
  const v = volume(files, {
    sectors,
    perCluster,
    rootEntries: 512,
    fatSectors: Math.ceil(((sectors / perCluster + 2) * 2) / 512),
    bits: 16,
    media: 0xf8,
    spt,
    heads,
    hidden: spt,
    drive: 0x80,
    label,
  })
  const img = new Uint8Array(all * 512)
  img.set(v, spt * 512)
  if (boot) {
    img.set(boot.slice(0, 3), spt * 512)
    img.set(boot.slice(62, 510), spt * 512 + 62)
    img.set(MBR, 0)
    img.set([16, 0, 1, 0, 0, 0x7c, 0, 0, spt, 0, 0, 0, 0, 0, 0, 0], 0x40)
  }
  const p = 446
  img[p] = 0x80
  img[p + 1] = 1
  img[p + 2] = 1
  img[p + 3] = 0
  img[p + 4] = sectors < 65536 ? 4 : 6
  img[p + 5] = heads - 1
  img[p + 6] = spt | (((cyl - 1) >> 2) & 0xc0)
  img[p + 7] = (cyl - 1) & 255
  u32(img, p + 8, spt)
  u32(img, p + 12, sectors)
  img[510] = 0x55
  img[511] = 0xaa
  return img
}

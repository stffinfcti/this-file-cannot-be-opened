// Opens the packages old programs came in: ZIP, self-extracting ZIP and LHA, packages cut into disks (.1 .2 .3), and Microsoft's own squeezed files.
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import { spawnSync } from 'node:child_process'
import { expand, opened } from '../web/js/expand.js'
const walk = d =>
  fs
    .readdirSync(d, { withFileTypes: true })
    .flatMap(n => (n.isDirectory() ? walk(path.join(d, n.name)) : n.isFile() ? [path.join(d, n.name)] : []))
function open(file, to) {
  fs.mkdirSync(to, { recursive: true })
  for (const [c, ...a] of [
    ['unzip', '-o', '-q', '-P', '', file, '-d', to],
    ['lha', '-xqfw=' + to, file],
    ['bsdtar', '-xf', file, '-C', to],
  ]) {
    spawnSync(c, a, { timeout: 30000, stdio: 'ignore' })
    if (walk(to).length) return true
  }
  return false
}
export function unpack(name, bytes) {
  // gives [{path, data, date}]
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-'))
  try {
    const f = path.join(tmp, path.basename(name))
    fs.writeFileSync(f, bytes)
    let dir = path.join(tmp, 'x')
    if (!/\.(zip|exe|lzh|lha|arj)$/i.test(name) || !open(f, dir))
      return [{ path: path.basename(name).toUpperCase(), data: new Uint8Array(bytes) }]
    const parts = walk(dir)
      .filter(p => /\.\d$/.test(p))
      .sort()
    if (parts.length) {
      const all = path.join(tmp, 'joined.exe'),
        d2 = path.join(tmp, 'y')
      fs.writeFileSync(all, Buffer.concat(parts.map(p => fs.readFileSync(p))))
      if (open(all, d2)) dir = d2
    }
    return walk(dir).map(p => {
      let data = new Uint8Array(fs.readFileSync(p)),
        n = path.relative(dir, p)
      const date = fs.statSync(p).mtime
      try {
        const x = expand(data)
        if (x) {
          data = x.data
          n = opened(n, x)
        }
      } catch {}
      return { path: n.toUpperCase().replaceAll('\\', '/'), data, date }
    })
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
}

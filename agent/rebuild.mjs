// Any computer of any night can be built again from the notebook alone.
//   node agent/rebuild.mjs LOG.json NUMBER OUT.img.gz [FOLDER]      FOLDER: files that are laid beside the program (settings for the sound card)
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { dos } from '../pc/disk.mjs'
import { unpack } from '../pc/unpack.mjs'
import { get } from './shops.mjs'

const [, , logFile, number, out, folder] = process.argv
const log = JSON.parse(fs.readFileSync(logFile)),
  t = log.attempts.find(a => a.n === +number && a.phase !== 'recipe')
const files = []
for (const p of t.programs) {
  const pack = unpack(p.url.split('/').pop(), await get(p.url)).map(f => ({ ...f, path: p.as + '/' + f.path }))
  if (folder)
    for (const n of fs.readdirSync(folder)) {
      const old = pack.findIndex(f => f.path === p.as + '/' + n.toUpperCase())
      if (old >= 0) pack.splice(old, 1)
      pack.push({ path: p.as + '/' + n.toUpperCase(), data: new Uint8Array(fs.readFileSync(path.join(folder, n))) })
    }
  files.push(...pack)
}
fs.writeFileSync(out, zlib.gzipSync(dos({ files, ...t.setup }), { level: 9 }))
console.log(t.name || t.programs.map(p => p.as).join(' + '), files.length, 'files,', (fs.statSync(out).size / 1e6).toFixed(1), 'MB')

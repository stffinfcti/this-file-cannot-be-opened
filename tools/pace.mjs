// How fast does a recording run on this machine? Plays it once and keeps a picture every two seconds.
//   node tools/pace.mjs PACKAGE.zip RECORDING OUT.png [ems]
import fs from 'node:fs'
import path from 'node:path'
import { computer, rest, sheet } from '../pc/pc.mjs'
import { dos } from '../pc/disk.mjs'
import { unpack } from '../pc/unpack.mjs'
import { floppy } from '../web/js/fat.js'
const [, , pack, rec, out, ems] = process.argv
const files = unpack(path.basename(pack), fs.readFileSync(pack)).map(f => ({ ...f, path: 'DOOM/' + f.path }))
const pc = await computer({
  disk: dos({ files, ems: !!ems, mouse: !!ems, mb: 24 }),
  floppy: floppy([{ path: path.basename(rec), data: new Uint8Array(fs.readFileSync(rec)) }]),
})
await pc.until(s => /C:\\>/.test(s))
await pc.type(`cd doom\ncopy a:${path.basename(rec).toLowerCase()}\ndoom -playdemo ${path.basename(rec).toLowerCase().split('.')[0]}\n`)
const t = Date.now(),
  f = []
while (!pc.scr.graphical && Date.now() - t < 40000) await rest(50)
console.log('first picture after', ((Date.now() - t) / 1000).toFixed(1), 's')
for (let i = 0; i < 20; i++) {
  await rest(2000)
  f.push(pc.frame())
}
fs.writeFileSync(out, sheet(f, 5))
process.exit(0)

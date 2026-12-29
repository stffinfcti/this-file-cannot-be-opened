// The test for files without words: the same recipe with an empty file of the same name must not show the proof.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { Bench } from '../agent/bench.mjs'
import { computer } from '../pc/pc.mjs'

const web = p => fs.readFileSync(new URL('../web/' + p, import.meta.url))
const steps = [
  { type: 'a:\n', wait: 1 },
  { type: 'c:\\gwbasic\\devel\\gwbasic\\gwbasic donkey.bas\n', wait: 4 },
]

test('the picture comes from the file, and not from the program', async () => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-')),
    log = { attempts: [], found: { n: 1, name: 'GW-BASIC' } }
  const file = { short: 'DONKEY.BAS', bytes: web('files/DONKEY.BAS'), saved: new Date(1982, 4, 7) }
  const bench = new Bench(file, out, log),
    disk = new Uint8Array(zlib.gunzipSync(web('disks/donkey.img.gz')))
  const pc = await computer({ disk, floppy: bench.floppy() })
  await pc.until(s => /C:\\>/.test(s))
  for (const s of steps) {
    await pc.type(s.type)
    await new Promise(r => setTimeout(r, s.wait * 1000))
  }
  const kept = { disk, frame: pc.frame(), near: 0.004 }
  await pc.stop()
  const full = await bench.replay(kept, steps),
    empty = await bench.replay(kept, steps, { empty: true, patience: 3 })
  assert.ok(full.after > 0, 'with the file the proof comes again')
  assert.equal(empty.after, null, 'with an empty file it does not')
})

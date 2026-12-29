// Every computer on the shelf still opens its file. This is what a visitor's browser does, without the browser.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import zlib from 'node:zlib'
import { computer, rest } from '../pc/pc.mjs'
import { floppy } from '../web/js/fat.js'
import { unlike, SAME } from '../web/js/same.js'

const WEB = new URL('../web/', import.meta.url).pathname
const shelf = JSON.parse(fs.readFileSync(WEB + 'files/shelf.json'))

// the pixels of a PNG that pc/png.mjs has written
function pixels(file) {
  const b = fs.readFileSync(file),
    parts = []
  for (let p = 33; p < b.length; p += b.readUInt32BE(p) + 12)
    if (b.toString('latin1', p + 4, p + 8) === 'IDAT') parts.push(b.subarray(p + 8, p + 8 + b.readUInt32BE(p)))
  const w = b.readUInt32BE(16),
    h = b.readUInt32BE(20),
    raw = zlib.inflateSync(Buffer.concat(parts)),
    data = new Uint8ClampedArray(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) for (let c = 0; c < 3; c++) data[(y * w + x) * 4 + c] = raw[y * (w * 3 + 1) + 1 + x * 3 + c]
  return { w, h, data }
}

for (const f of shelf.filter(f => typeof f.disk === 'string')) {
  test(`${f.name} opens with ${f.by}`, { timeout: 120000 }, async () => {
    const pc = await computer({
      disk: new Uint8Array(zlib.gunzipSync(fs.readFileSync(WEB + f.disk))),
      floppy: floppy([{ path: f.name, data: new Uint8Array(fs.readFileSync(WEB + f.path)), date: new Date(f.saved) }]),
    })
    await pc.until(s => /C:\\>\s*$/.test(s))
    for (const s of f.steps) {
      if (s.type) await pc.type(s.type)
      if (s.until) assert.ok(await pc.until(t => t.includes(s.until), 40000), `the screen never said "${s.until}":\n${pc.text()}`)
      if (s.wait) await rest(s.wait * 1000)
    }
    if (f.proof) {
      const goal = pixels(WEB + f.proof),
        end = Date.now() + 60000
      while (unlike(pc.frame(), goal) >= SAME && Date.now() < end) await rest(200)
      assert.ok(unlike(pc.frame(), goal) < SAME, 'the screen shows what the agent saw')
    }
    if (f.id === 'song') {
      await rest(2000)
      assert.ok(pc.sound().now > 0.01, 'the song can be heard')
    }
    await pc.stop()
  })
}

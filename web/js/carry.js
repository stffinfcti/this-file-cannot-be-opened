// Makes "the computer in one file": the old file, the program that opens it, DOS, the PC and its screen in one page
// that still works when this site is gone. Runs in the browser (the button "Keep this computer") and on the Sprite (for the Box folder).
import { floppy } from './fat.js'

const pack = async b => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer())
const letters = b => {
  let s = ''
  for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000))
  return btoa(s)
}
const safe = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
const words = b => new TextDecoder().decode(b)
const day = d => new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' })

// file: { name, bytes, saved, colour, front, steps, tap, by, disk (raw bytes), night }      part(path): the bytes of one of this site's own files
export async function carry(file, part) {
  const [v86, bios, vga, wasm, box, grid, big, small, ...ours] = await Promise.all(
    [
      'lib/v86.js',
      'lib/seabios.bin',
      'lib/vgabios.bin',
      'lib/v86.wasm',
      `pic/${file.front}.webp`,
      `pic/${file.front}.json`,
      'type/redaction.woff2',
      'type/libre-franklin.woff2',
      'js/screen.js',
      'js/sound.js',
      'js/machine.js',
      'js/carried.js',
    ].map(part),
  )
  // our own modules in one piece, the emulator beside them
  const code = ours
    .map(words)
    .join('\n')
    .replace(/^import .*$/gm, '')
    .replace(/^export (?=(const|let|function|async|class)\b)/gm, '')
  const engine = `(function(){"use strict";${words(v86).replace(/export\s*\{\s*([\w$]+) as V86\s*,\s*([\w$]+) as get_charmap\s*\};?\s*$/, 'globalThis.V86=$1;globalThis.get_charmap=$2;')}})()`
  const face = JSON.parse(words(grid)), // where the glass is in the picture of the monitor, and how much of the picture is empty above it
    empty = face.top || 0,
    p = face.grid.flat(),
    x = p.map(a => a[0]),
    y = p.map(a => a[1]),
    x0 = Math.min(...x) - 0.004,
    y0 = Math.min(...y) - 0.004,
    x1 = Math.max(...x) + 0.004,
    y1 = Math.max(...y) + 0.004,
    pc = v => (v * 100).toFixed(2) + '%',
    down = v => pc(v / (1 - empty))
  const blocks = {
    engine: new TextEncoder().encode(engine),
    code: new TextEncoder().encode(code),
    wasm,
    bios,
    vga,
    disk: file.disk,
    floppy: floppy([{ path: file.name, data: file.bytes, date: new Date(file.saved) }]),
    old: file.bytes,
  }
  const packed = await Promise.all(
    Object.entries(blocks).map(async ([id, b]) => `<script type="text/plain" id="${id}">${letters(await pack(b))}</script>`),
  )
  const ink = file.ink || '#fff',
    info = JSON.stringify({ name: file.name, steps: file.steps, tap: file.tap }).replaceAll('<', '\\u003c')
  return `<!doctype html>
<!--
  ${safe(file.name)}, and the computer that opens it.

  Everything is in this one page: the old file, ${safe(file.by || 'the program')}, DOS, and a whole PC to run them on.
  It needs no server and no internet. Keep it beside the old file.

  To whoever finds this when browsers do not show such pages any more: the long blocks at the end are gzip, written as base64.
  "old" is the file itself, byte for byte. "disk" is a hard disk (FAT16, DOS, the program). "floppy" is a 1.44 MB floppy disk with the
  file on it. "bios", "vga" and "wasm" are the PC. Any emulator of an IBM PC will start from "disk". Then type:
${file.steps
  .flatMap(s =>
    s.type
      ? s.type
          .split('\n')
          .filter(Boolean)
          .map(l => '      ' + safe(l))
      : s.press
        ? ['      (press ' + safe(s.press) + ')']
        : [],
  )
  .join('\n')}

  Inside: v86 (Fabian Hemmer, BSD-2-Clause), SeaBIOS and its VGA BIOS (LGPL-3.0), FreeDOS (GPL-2.0), Jemm (artistic licence),
  the typefaces Redaction and Libre Franklin (OFL). The program on the disk belongs to its makers.
  Made by an agent on a Fly.io Sprite: https://github.com/stffinfcti/this-file-cannot-be-opened
-->
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(file.name)}</title>
<style>
@font-face { font-family: Redaction; src: url(data:font/woff2;base64,${letters(big)}) format("woff2"); }
@font-face { font-family: Franklin; src: url(data:font/woff2;base64,${letters(small)}) format("woff2"); font-weight: 100 900; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; background: ${file.colour}; color: ${ink}; font: 400 17px/1.5 Franklin, sans-serif; -webkit-font-smoothing: antialiased; display: grid; align-content: center; justify-items: center; gap: 2.2vh; padding: 3vh 5vw; }
#pc { position: relative; width: min(86vw, ${(74 / (1 - empty)).toFixed(1)}vh); aspect-ratio: ${(1 / (1 - empty)).toFixed(4)}; }
#pc img { position: absolute; left: 0; bottom: 0; width: 100%; pointer-events: none; }
#tube { position: absolute; left: ${pc(x0)}; top: ${down(y0 - empty)}; width: ${pc(x1 - x0)}; height: ${down(y1 - y0)}; background: #000; }
#glass { position: absolute; left: 2%; top: 2.2%; width: 96%; height: 95.6%; outline: 0; cursor: pointer; }
:fullscreen #glass { inset: 0; margin: auto; width: min(100vw, 133.33vh); height: min(100vh, 75vw); }
#words { width: min(88vw, 1040px); display: flex; gap: 18px 56px; align-items: center; justify-content: space-between; }
#words > div:first-child { flex: 1 1 22em; }
@media (max-width: 860px) { #words { flex-direction: column; align-items: flex-start; } #words > div:first-child { flex: none; } }
h1 { font: 400 clamp(30px, 4vw, 50px)/1 Redaction, Georgia, serif; letter-spacing: -.018em; margin: 0 0 .28em; }
p { margin: 0; max-width: 34em; text-wrap: pretty; }
div#acts { display: flex; flex-wrap: wrap; gap: 10px 24px; align-items: center; flex: 0 1 auto; }
button { font: 600 16px Franklin, sans-serif; color: inherit; background: none; border: 0; padding: .5em 0; cursor: pointer; text-decoration: underline; text-underline-offset: .28em; }
#on { background: ${ink}; color: ${file.colour}; font-weight: 650; padding: .86em 1.25em; border-radius: 4px; text-decoration: none; }
#on:disabled { opacity: .75; cursor: default; }
body:not(.on) #full { display: none; }
:focus-visible { outline: 3px solid ${ink}; outline-offset: 4px; border-radius: 3px; }
</style></head><body>
<div id="pc"><div id="tube"><canvas id="glass" width="4" height="3" tabindex="0" aria-label="The screen of the old computer"></canvas></div><img alt="" src="data:image/webp;base64,${letters(box)}"></div>
<div id="words"><div><h1>${safe(file.name)}</h1><p>Saved ${file.when || 'on ' + day(file.saved)}. Opened again on ${day(file.opened || Date.now())}${file.by ? `, by ${safe(file.by)}` : ''}. The whole computer is inside this page. It needs no internet, so keep it beside the old file.</p></div>
<div id="acts"><button id="on">Switch it on</button><button id="full">Full screen</button><button id="out">Take the old file out</button></div></div>
<script type="application/json" id="info">${info}</script>
${packed.join('\n')}
<script>
(async () => {          // unpack the emulator and our own code, then run them
  for (const id of ['engine', 'code']) {
    const bytes = Uint8Array.from(atob(document.getElementById(id).textContent), c => c.charCodeAt(0)), s = document.createElement('script')
    s.textContent = await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); if (id === 'code') s.type = 'module'
    document.body.append(s)
  }
})()
</script>
</body></html>
`
}

// The page inside "the computer in one file". Everything it needs came with it: it opens without a server and without the internet.
import { volume } from './sound.js'
import { machine, follow, rest } from './machine.js'

// opened from a disk, a browser takes the little sound program only as a data address
if (globalThis.AudioWorklet) {
  const real = AudioWorklet.prototype.addModule
  AudioWorklet.prototype.addModule = async function (url, o) {
    return real.call(
      this,
      String(url).startsWith('blob:') ? 'data:text/javascript,' + encodeURIComponent(await (await fetch(url)).text()) : url,
      o,
    )
  }
}

const by = s => document.querySelector(s),
  info = JSON.parse(by('#info').textContent)
async function part(id) {
  // one block of this file, unpacked
  const packed = Uint8Array.from(atob(by('#' + id).textContent.trim()), c => c.charCodeAt(0))
  return new Uint8Array(await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}
const glass = by('#glass'),
  pen = glass.getContext('2d'),
  on = by('#on')
let m = null
function paint() {
  const p = m && !m.dead && m.screen.draw()
  if (p) {
    if (glass.width !== p.w || glass.height !== p.h) {
      glass.width = p.w
      glass.height = p.h
    }
    pen.putImageData(new ImageData(p.data.slice(), p.w, p.h), 0, 0)
  }
  requestAnimationFrame(paint)
}
async function start() {
  on.disabled = true
  on.textContent = 'Starting'
  m?.off()
  const [bios, vga, wasm, disk, floppy] = await Promise.all(['bios', 'vga', 'wasm', 'disk', 'floppy'].map(part))
  m = await machine({ parts: { bios, vga, wasm, disk }, floppy })
  document.body.classList.add('on')
  glass.focus()
  await follow(m, info.steps)
  on.disabled = false
  on.textContent = 'Start again'
  m.hands(true)
}
on.onclick = start
glass.onclick = () => {
  m?.hands(true)
  glass.focus()
  if (info.tap && matchMedia('(pointer: coarse)').matches) m?.press(info.tap)
}
addEventListener('pointerdown', e => {
  if (e.target !== glass) m?.hands(false)
})
by('#full').onclick = () => {
  by('#tube').requestFullscreen?.()
  m?.hands(true)
}
by('#out').onclick = async () => {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([await part('old')]))
  a.download = info.name
  a.click()
  await rest(4000)
  URL.revokeObjectURL(a.href)
}
document.addEventListener('visibilitychange', () => (document.hidden ? m?.pause() : m?.go()))
paint()
volume(true)
document.body.dataset.ready = '1'
globalThis.carried = {
  get m() {
    return m
  },
}

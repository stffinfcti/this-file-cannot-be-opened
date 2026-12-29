// A period computer without a screen of its own: start it, type, press, look, stop. The same emulator runs in the page.
import { V86, get_charmap } from './v86.mjs'
import { Screen } from '../web/js/screen.js'
import { png } from './png.mjs'
import fs from 'node:fs'
const LIB = new URL('../web/lib/', import.meta.url).pathname,
  ab = u => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength)
export const rest = ms => new Promise(r => setTimeout(r, ms))
// keys that are not letters, as the keyboard of 1990 sent them
const K = {
  enter: 0x1c,
  esc: 1,
  tab: 0x0f,
  space: 0x39,
  backspace: 0x0e,
  up: 0xe048,
  down: 0xe050,
  left: 0xe04b,
  right: 0xe04d,
  home: 0xe047,
  end: 0xe04f,
  pgup: 0xe049,
  pgdn: 0xe051,
  ins: 0xe052,
  del: 0xe053,
  ctrl: 0x1d,
  alt: 0x38,
  shift: 0x2a,
  ...Object.fromEntries([...Array(10)].map((_, i) => ['f' + (i + 1), 0x3b + i])),
  f11: 0x57,
  f12: 0x58,
  ...Object.fromEntries([...'qwertyuiop'].map((c, i) => [c, 0x10 + i])),
  ...Object.fromEntries([...'asdfghjkl'].map((c, i) => [c, 0x1e + i])),
  ...Object.fromEntries([...'zxcvbnm'].map((c, i) => [c, 0x2c + i])),
  ...Object.fromEntries([...'1234567890'].map((c, i) => [c, 2 + i])),
}
export function codes(combo) {
  const ks = combo
    .toLowerCase()
    .split('+')
    .map(k => K[k.trim()])
  if (ks.some(k => k === undefined)) throw Error('no such key: ' + combo + ' (known: ' + Object.keys(K).join(' ') + ')')
  const down = k => (k > 255 ? [k >> 8, k & 255] : [k]),
    up = k => (k > 255 ? [k >> 8, (k & 255) | 0x80] : [k | 0x80])
  return [ks.flatMap(down), ks.reverse().flatMap(up)]
}
const BLACK = { w: 320, h: 200, data: new Uint8ClampedArray(320 * 200 * 4).map((_, i) => (i % 4 === 3 ? 255 : 0)) }
// several pictures on one sheet, in reading order
export function sheet(frames, cols = 3) {
  const w = Math.max(...frames.map(f => f.w)),
    h = Math.max(...frames.map(f => f.h)),
    gap = 6,
    rows = Math.ceil(frames.length / cols),
    W = cols * (w + gap) + gap,
    H = rows * (h + gap) + gap,
    out = new Uint32Array(W * H).fill(0xffffffff)
  frames.forEach((f, i) => {
    const src = new Uint32Array(f.data.buffer, f.data.byteOffset, f.w * f.h),
      x = gap + (i % cols) * (w + gap),
      y = gap + Math.floor(i / cols) * (h + gap)
    for (let r = 0; r < f.h; r++) out.set(src.subarray(r * f.w, (r + 1) * f.w), (y + r) * W + x)
  })
  return png({ w: W, h: H, data: new Uint8ClampedArray(out.buffer) })
}
// small pictures are enlarged dot by dot, in the shape the old monitor gave them, or nobody can read the numbers in them
export function grow({ w, h, data }) {
  const k = w < 400 ? 3 : w < 760 ? 2 : 1
  if (k === 1) return png({ w, h, data })
  const tall = Math.round(w * k * 0.75),
    W = w * k,
    src = new Uint32Array(data.buffer, data.byteOffset, w * h),
    out = new Uint32Array(W * tall)
  for (let y = 0; y < tall; y++) {
    const r = Math.floor((y * h) / tall) * w
    for (let x = 0; x < W; x++) out[y * W + x] = src[r + ((x / k) | 0)]
  }
  return png({ w: W, h: tall, data: new Uint8ClampedArray(out.buffer) })
}
export { png }
export async function computer({ disk, floppy, memory = 32 }) {
  const H = disk && ab(disk),
    scr = new Screen(get_charmap('cp437')),
    bin = n => ({ buffer: ab(fs.readFileSync(LIB + n)) })
  const e = new V86({
    wasm_path: LIB + 'v86.wasm',
    memory_size: memory << 20,
    vga_memory_size: 2 << 20,
    screen: { adapter: scr },
    bios: bin('seabios.bin'),
    vga_bios: bin('vgabios.bin'),
    ...(floppy && { fda: { buffer: ab(floppy) } }),
    ...(H && { hda: { buffer: H } }),
    boot_order: 0x312,
    autostart: true,
    disable_speaker: true,
  })
  await new Promise(r => e.add_listener('emulator-ready', r))
  e.bus.send('speaker-has-initialized')
  // the sound card is listened to, not heard: how loud, for how long
  const ear = { rate: 0, n: 0, sum: 0, on: false, last: [] }
  e.add_listener('dac-tell-sampling-rate', r => {
    ear.rate = r
  })
  e.add_listener('dac-enable', () => (ear.on = true))
  e.add_listener('dac-disable', () => (ear.on = false))
  e.add_listener('dac-send-data', ([l]) => {
    let q = 0
    for (const v of l) q += v * v
    ear.sum += q
    ear.n += l.length
    ear.last.push([l.length, q])
    while (ear.last.reduce((s, x) => s + x[0], 0) > 3 * (ear.rate || 22050)) ear.last.shift()
    ear.keep?.push(Float32Array.from(l))
  })
  const tick = setInterval(() => {
    if (ear.on) for (let i = 0; i < 2; i++) e.bus.send('dac-request-data')
  }, 20)
  // a monitor asks for its picture 70 times a second, and games wait for that: without it they run in slow motion
  const beam = setInterval(() => {
    if (scr.graphical && scr.fill) scr.fill()
  }, 14)
  const me = {
    e,
    scr,
    disk: () => new Uint8Array(H),
    text: () => scr.text(),
    picture: () => png(scr.draw(true) || BLACK),
    frame: () => {
      const f = scr.draw(true) || BLACK
      return { w: f.w, h: f.h, data: f.data.slice() }
    },
    sound: () => ({
      seconds: ear.rate ? +(ear.n / ear.rate).toFixed(1) : 0,
      loudness: ear.n ? +Math.sqrt(ear.sum / ear.n).toFixed(4) : 0,
      now: ear.last.length ? +Math.sqrt(ear.last.reduce((s, x) => s + x[1], 0) / ear.last.reduce((s, x) => s + x[0], 0)).toFixed(4) : 0,
    }),
    ear,
    type: (s, d = 18) => e.keyboard_send_text(s, d),
    async press(combo) {
      const [d, u] = codes(combo)
      e.keyboard_send_scancodes(d)
      await rest(40)
      e.keyboard_send_scancodes(u)
      await rest(40)
    },
    async until(f, ms = 15000) {
      const t = Date.now()
      while (Date.now() - t < ms) {
        if (f(scr.text())) return true
        await rest(60)
      }
      return false
    },
    pause: () => e.stop(),
    go: () => e.run(),
    async stop() {
      clearInterval(tick)
      clearInterval(beam)
      await e.destroy()
    },
  }
  return me
}

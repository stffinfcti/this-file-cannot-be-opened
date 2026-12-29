// One old computer in the visitor's browser: it starts from a kept disk, with the old file on a floppy in drive A.
import { V86, get_charmap } from '../lib/v86.js'
import { Screen } from './screen.js'
import { dos, PARTS } from './dos.js'
import { unzip } from './unzip.js'

const here = new URL('../', import.meta.url).href
const cache = new Map()
export const rest = ms => new Promise(r => setTimeout(r, ms))

// Everything is fetched once and kept. ".gz" files are unpacked on the way in.
export function load(path) {
  if (!cache.has(path)) cache.set(path, fetch(new URL(path, here)).then(async r => {
    if (!r.ok) throw Error(`${path}: ${r.status}`)
    return new Uint8Array(await (path.endsWith('.gz') ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) : r).arrayBuffer())
  }).catch(e => { cache.delete(path); throw e }))
  return cache.get(path)
}
export const warm = disk => Promise.all([load('lib/seabios.bin'), load('lib/vgabios.bin'), hard(disk)])

// A disk is either one the agent kept, or a list of what belongs on it. Then it is put together here, in the browser,
// from the makers' own package. That is the way for programs that we may use but not hand out.
const made = new Map()
export function hard(disk) {
  if (typeof disk === 'string') return load(disk)
  if (!made.has(disk)) made.set(disk, (async () => {
    const [pack, ...parts] = await Promise.all([load(disk.from).then(unzip), ...PARTS.map(n => load('lib/dos/' + n))])
    return dos(Object.fromEntries(PARTS.map((n, i) => [n, parts[i]])), { ...disk, files: pack.map(f => ({ ...f, path: disk.as + '/' + f.path })) })
  })().catch(e => { made.delete(disk); throw e }))
  return made.get(disk)
}

// The keyboard of 1990: what each key of today would have sent (American layout, set 1)
const ROWS = [[0x02, '1234567890-=', '!@#$%^&*()_+'], [0x10, 'qwertyuiop[]', 'QWERTYUIOP{}'], [0x1e, "asdfghjkl;'`", 'ASDFGHJKL:"~'], [0x2b, '\\zxcvbnm,./', '|ZXCVBNM<>?']]
const CHARS = { ' ': [0x39], '\n': [0x1c], '\t': [0x0f] }
for (const [first, low, high] of ROWS) [...low].forEach((c, i) => { CHARS[c] = [first + i]; CHARS[high[i]] = [first + i, true] })
const KEYS = { enter: 0x1c, esc: 1, tab: 0x0f, space: 0x39, backspace: 0x0e, up: 0xe048, down: 0xe050, left: 0xe04b, right: 0xe04d, home: 0xe047, end: 0xe04f, pgup: 0xe049, pgdn: 0xe051, ins: 0xe052, del: 0xe053, ctrl: 0x1d, alt: 0x38, shift: 0x2a, f11: 0x57, f12: 0x58 }
for (let i = 0; i < 10; i++) KEYS['f' + (i + 1)] = 0x3b + i
for (const c of 'abcdefghijklmnopqrstuvwxyz1234567890') KEYS[c] = CHARS[c][0]
const CODES = { Enter: 0x1c, NumpadEnter: 0xe01c, Escape: 1, Tab: 0x0f, Space: 0x39, Backspace: 0x0e, ArrowUp: 0xe048, ArrowDown: 0xe050, ArrowLeft: 0xe04b, ArrowRight: 0xe04d, Home: 0xe047, End: 0xe04f, PageUp: 0xe049, PageDown: 0xe051, Insert: 0xe052, Delete: 0xe053, ControlLeft: 0x1d, ControlRight: 0xe01d, AltLeft: 0x38, AltRight: 0xe038, ShiftLeft: 0x2a, ShiftRight: 0x36, CapsLock: 0x3a, Minus: 0x0c, Equal: 0x0d, BracketLeft: 0x1a, BracketRight: 0x1b, Semicolon: 0x27, Quote: 0x28, Backquote: 0x29, Backslash: 0x2b, IntlBackslash: 0x56, Comma: 0x33, Period: 0x34, Slash: 0x35 }
const code = c => CODES[c] || (/^Key[A-Z]$|^Digit\d$/.test(c) ? KEYS[c.at(-1).toLowerCase()] : /^F\d\d?$/.test(c) ? KEYS[c.toLowerCase()] : 0)
const bytes = (k, up) => (k > 255 ? [k >> 8, (k & 255) | (up ? 0x80 : 0)] : [k | (up ? 0x80 : 0)])

export async function machine({ disk, floppy, memory = 32, quiet = false }) {
  const [bios, vga, kept] = await warm(disk)
  const screen = new Screen(get_charmap('cp437')), hd = kept.slice()       // a copy: the kept disk itself is never written to
  const pc = new V86({
    wasm_path: here + 'lib/v86.wasm', memory_size: memory << 20, vga_memory_size: 2 << 20, boot_order: 0x312, autostart: true,
    screen: { adapter: screen }, bios: { buffer: bios.slice().buffer }, vga_bios: { buffer: vga.slice().buffer },
    hda: { buffer: hd.buffer }, ...(floppy && { fda: { buffer: floppy.slice().buffer } }), disable_mouse: true, disable_keyboard: true, disable_speaker: quiet,
  })
  await new Promise(r => pc.add_listener('emulator-ready', r))
  const send = (k, up) => pc.keyboard_send_scancodes(bytes(k, up)), held = new Set()
  const onKey = e => {                       // the visitor's own keys, only while the old computer has the word
    const k = code(e.code); if (!k || e.metaKey) return
    e.preventDefault(); e.stopPropagation()
    if (e.type === 'keydown') { held.add(k); send(k) } else if (held.delete(k)) send(k, true)
  }
  const me = {
    pc, screen, dead: false, running: true,
    text: () => screen.text(),
    async until(test, ms = 30000) {
      for (let left = ms; left > 0 && !me.dead; left -= 60) { if (test(screen.text(), screen)) return true; await rest(60) }
      return false
    },
    async type(text, gap = 42) {
      for (const c of text) {
        const [k, shift] = CHARS[c] || []; if (!k) continue
        if (me.dead) return
        if (shift) send(KEYS.shift)
        send(k); await rest(gap * 0.45); send(k, true)
        if (shift) send(KEYS.shift, true)
        await rest(gap * (0.35 + Math.random() * 0.8))         // nobody types like a clock
      }
    },
    async press(combo) {
      const ks = combo.toLowerCase().split('+').map(k => KEYS[k.trim()])
      if (ks.some(k => !k)) throw Error('no such key: ' + combo)
      ks.forEach(k => send(k)); await rest(60); ks.reverse().forEach(k => send(k, true))
    },
    hands(yes) {
      for (const t of ['keydown', 'keyup']) yes ? addEventListener(t, onKey, true) : removeEventListener(t, onKey, true)
      if (!yes) { held.forEach(k => send(k, true)); held.clear() }
    },
    pause() { if (me.running && !me.dead) { me.running = false; pc.stop() } },
    go() { if (!me.running && !me.dead) { me.running = true; pc.run() } },
    off() { if (!me.dead) { me.hands(false); me.dead = true; pc.destroy() } },
  }
  return me
}

// A recipe is what the agent wrote down after the file was open. Steps: {type}, {press}, {until: "text on the screen"}, {picture: true}, {wait: seconds}
export async function follow(m, steps, tell = () => {}) {
  await m.until(s => /C:\\>\s*$/.test(s))
  await rest(500)
  for (const s of steps) {
    if (m.dead) return false
    if (s.type) await m.type(s.type)
    if (s.press) await m.press(s.press)
    if (s.until) await m.until(t => t.includes(s.until), 45000)
    if (s.picture) await m.until((_, scr) => scr.graphical && scr.w > 0, 60000)
    tell(s)
    if (s.wait) await rest(s.wait * 1000)
  }
  return !m.dead
}

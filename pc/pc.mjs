// A period computer without a screen of its own: start it, type, press, look, stop. The same emulator runs in the page.
import { V86, get_charmap } from './v86.mjs'; import { Screen } from '../web/js/screen.js'; import { png } from './png.mjs'; import fs from 'node:fs'
const LIB = new URL('../web/lib/', import.meta.url).pathname, ab = u => u.buffer.slice(u.byteOffset, u.byteOffset + u.byteLength); export const rest = ms => new Promise(r => setTimeout(r, ms))
// keys that are not letters, as the keyboard of 1990 sent them
const K = { enter: 0x1C, esc: 1, tab: 0x0F, space: 0x39, backspace: 0x0E, up: 0xE048, down: 0xE050, left: 0xE04B, right: 0xE04D, home: 0xE047, end: 0xE04F, pgup: 0xE049, pgdn: 0xE051, ins: 0xE052, del: 0xE053, ctrl: 0x1D, alt: 0x38, shift: 0x2A, ...Object.fromEntries([...Array(10)].map((_, i) => ['f' + (i + 1), 0x3B + i])), f11: 0x57, f12: 0x58, ...Object.fromEntries([...'qwertyuiop'].map((c, i) => [c, 0x10 + i])), ...Object.fromEntries([...'asdfghjkl'].map((c, i) => [c, 0x1E + i])), ...Object.fromEntries([...'zxcvbnm'].map((c, i) => [c, 0x2C + i])), ...Object.fromEntries([...'1234567890'].map((c, i) => [c, 2 + i])) }
export function codes(combo) { const ks = combo.toLowerCase().split('+').map(k => K[k.trim()]); if (ks.some(k => k === undefined)) throw Error('no such key: ' + combo + ' (known: ' + Object.keys(K).join(' ') + ')'); const down = k => k > 255 ? [k >> 8, k & 255] : [k], up = k => k > 255 ? [k >> 8, k & 255 | 0x80] : [k | 0x80]; return [ks.flatMap(down), ks.reverse().flatMap(up)] }
export async function computer({ disk, floppy, memory = 32 }) {
  const H = disk && ab(disk), scr = new Screen(get_charmap('cp437')), bin = n => ({ buffer: ab(fs.readFileSync(LIB + n)) })
  const e = new V86({ wasm_path: LIB + 'v86.wasm', memory_size: memory << 20, vga_memory_size: 2 << 20, screen: { adapter: scr }, bios: bin('seabios.bin'), vga_bios: bin('vgabios.bin'), ...(floppy && { fda: { buffer: ab(floppy) } }), ...(H && { hda: { buffer: H } }), boot_order: 0x312, autostart: true, disable_speaker: true })
  await new Promise(r => e.add_listener('emulator-ready', r)); e.bus.send('speaker-has-initialized')
  // the sound card is listened to, not heard: how loud, for how long
  const ear = { rate: 0, n: 0, sum: 0, on: false }; e.add_listener('dac-tell-sampling-rate', r => { ear.rate = r }); e.add_listener('dac-enable', () => ear.on = true); e.add_listener('dac-disable', () => ear.on = false); e.add_listener('dac-send-data', ([l]) => { for (const v of l) ear.sum += v * v; ear.n += l.length; ear.keep?.push(Float32Array.from(l)) }); const tick = setInterval(() => { if (ear.on) for (let i = 0; i < 2; i++) e.bus.send('dac-request-data') }, 20)
  const me = {
    e, scr, disk: () => new Uint8Array(H), text: () => scr.text(), picture: () => png(scr.draw(true) || { w: 1, h: 1, data: new Uint8Array(4) }),
    sound: () => ({ seconds: ear.rate ? +(ear.n / ear.rate).toFixed(1) : 0, loudness: ear.n ? +Math.sqrt(ear.sum / ear.n).toFixed(4) : 0 }), ear,
    type: (s, d = 18) => e.keyboard_send_text(s, d), async press(combo) { const [d, u] = codes(combo); e.keyboard_send_scancodes(d); await rest(40); e.keyboard_send_scancodes(u); await rest(40) },
    async until(f, ms = 15000) { const t = Date.now(); while (Date.now() - t < ms) { if (f(scr.text())) return true; await rest(60) } return false }, pause: () => e.stop(), go: () => e.run(), async stop() { clearInterval(tick); await e.destroy() } }
  return me
}

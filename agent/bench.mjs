// The bench: the packages that have been fetched, the one computer that is running, and what became of every computer before it.
import fs from 'node:fs'
import path from 'node:path'
import { computer, rest, sheet, grow } from '../pc/pc.mjs'
import { dos } from '../pc/disk.mjs'
import { unpack } from '../pc/unpack.mjs'
import { floppy } from '../web/js/fat.js'
import { unlike, SAME } from '../web/js/same.js'
import { clean } from './words.mjs'
import { get } from './shops.mjs'

export const QUIET = 0.004 // less than this is silence
export const enter = s => String(s).replaceAll('\\n', '\n') // the model sometimes writes the two signs instead of the key
const prompt = s => /C:\\>/.test(s)

export class Bench {
  packages = new Map()
  now = null // the computer that is running
  built = 0
  replaying = false

  constructor(file, out, log) {
    Object.assign(this, { file, out, log })
  }

  async fetch(url, name) {
    const as =
      name
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '')
        .slice(0, 8) || 'PROG'
    const files = unpack(url.split('/').pop(), await get(url))
    this.packages.set(as, { url, files })
    return { as, files }
  }

  // "NAME/FILE" as the model writes it
  find(place) {
    const [as, ...rest] = String(place).toUpperCase().split('/'),
      name = rest.join('/')
    return { as, name, pack: this.packages.get(as), file: this.packages.get(as)?.files.find(f => f.path === name) }
  }

  // the floppy disk with the old file; empty: a file of the same name and size with nothing in it
  floppy(empty = false) {
    const { short, bytes, saved } = this.file
    return floppy([{ path: short, data: empty ? new Uint8Array(bytes.length) : new Uint8Array(bytes), date: saved }])
  }

  async build({ name, idea, programs, ems, mouse, phase }) {
    const list = programs.map(p => String(p).toUpperCase())
    for (const p of list)
      if (!this.packages.has(p)) throw Error(`${p} is not on the bench. There: ${[...this.packages.keys()].join(', ') || 'nothing yet'}`)
    const files = list.flatMap(p => this.packages.get(p).files.map(f => ({ ...f, path: `${p}/${f.path}` })))
    const size = files.reduce((s, f) => s + f.data.length, 0)
    const setup = { ems, mouse, mb: Math.max(20, Math.ceil((size / 1e6) * 1.6 + 6)) }
    const disk = dos({ files, ...setup }),
      n = ++this.built
    const pc = await computer({ disk, floppy: this.floppy() })
    this.now = {
      n,
      phase,
      name,
      idea,
      programs: list.map(as => ({ as, url: this.packages.get(as).url })),
      setup,
      disk,
      pc,
      keys: [],
      moves: 0,
      since: Date.now(),
    }
    this.log.now = { n, name }
    const eye = setInterval(() => this.show(), 500)
    await pc.until(prompt)
    await rest(250)
    clearInterval(eye)
    const seen = this.look(`Computer ${n} is running. `)
    pc.pause()
    return seen
  }

  // the screen as it is now, for whoever is watching the bench from outside
  show() {
    if (this.now) fs.writeFileSync(path.join(this.out, 'now.png'), this.now.pc.picture())
  }

  // lets the computer run for a while, and shows it once a second
  async run(seconds) {
    const eye = setInterval(() => this.show(), 1000)
    await rest(seconds * 1000)
    clearInterval(eye)
  }

  running() {
    if (!this.now) throw Error('no computer is running, build one first')
    return this.now
  }

  // What the screen says. Letters are passed on as letters, everything else as a picture.
  look(before = '') {
    const { pc, crashed } = this.running(),
      sound = pc.sound()
    this.show()
    if (crashed) before += 'The whole computer has broken down and does not react any more. This is the last thing it showed. '
    let heard = ''
    if (sound.seconds)
      heard = ` The sound card has played ${sound.seconds} s, in the last seconds ${sound.now < QUIET ? 'only silence' : 'sound, loudness ' + sound.now}.`
    if (pc.scr.graphical)
      return { text: `${before}The screen shows a picture, ${pc.scr.w}x${pc.scr.h}, attached.${heard}`, image: grow(pc.frame()) }
    const letters = clean(
      pc
        .text()
        .replace(/[ \t]+$/gm, '')
        .replace(/\n{3,}/g, '\n\n'),
    ).trim()
    return { text: `${before}The screen (letters, ${pc.scr.cols}x${pc.scr.rows}):\n${letters || '(nothing)'}${heard}` }
  }

  // one step of a person at the keyboard: do it, let the computer run for a while, look
  async step(step, seconds) {
    const now = this.running()
    let before = ''
    if (step.type && !step.type.endsWith('\n')) before = 'The last line has not been sent, Enter was not pressed after it. '
    if (++now.moves % 12 === 0)
      before += `(${now.moves} steps on this computer now. If it does not show the file as its maker left it, note why and change the computer.) `
    now.pc.go()
    if (step.type) await now.pc.type(step.type)
    if (step.press) await now.pc.press(step.press)
    now.keys.push({ ...step, wait: seconds })
    await this.run(Math.min(60, Math.max(0.5, +seconds || 1.5)))
    const seen = this.look(before)
    now.pc.pause()
    return seen
  }

  // nine pictures on one sheet, for things that move or pass quickly
  async watch(seconds) {
    const now = this.running(),
      s = Math.min(45, Math.max(3, +seconds || 9))
    now.frames = []
    now.pc.go()
    for (let i = 0; i < 9; i++) {
      await this.run(s / 9)
      now.frames.push(now.pc.frame())
    }
    const seen = this.look(`Nine pictures, one every ${(s / 9).toFixed(1)} s, from top left to bottom right, attached. After them: `)
    now.pc.pause()
    now.keys.push({ wait: s })
    return { text: seen.text.replace(', attached.', '.'), image: sheet(now.frames) }
  }

  // How much the picture moves by itself. A game never shows quite the same picture twice, a letter does;
  // measured in one and a half seconds, and never so much that another screen could pass for this one.
  async restless() {
    const { pc } = this.running(),
      first = pc.frame()
    let most = 0
    pc.go()
    for (let i = 0; i < 6; i++) {
      await rest(250)
      most = Math.max(most, unlike(pc.frame(), first))
    }
    pc.pause()
    return Math.min(0.012, Math.max(SAME, most * 1.25))
  }

  // The end of one computer. own: whether the sentence comes from the agent itself, or from the clock or the purse.
  async close(result, why, own = true) {
    const now = this.now
    if (!now) return
    const sound = now.pc.sound(),
      save = (name, data) => fs.writeFileSync(path.join(this.out, name), data)
    if (!now.crashed) now.pc.go()
    save(`try-${now.n}.png`, now.shown || now.pc.picture())
    if (now.frames) save(`try-${now.n}-sheet.png`, sheet(now.frames))
    const { n, phase, name, idea, programs, setup, keys } = now
    this.log.attempts.push({
      n,
      phase,
      name,
      idea,
      programs,
      setup,
      keys,
      result,
      why,
      sound,
      screen: clean(now.pc.text()).trim().slice(0, 700),
      seconds: Math.round((Date.now() - now.since) / 1000),
      ...(!own && { cut: true }),
    })
    this.now = this.log.now = null
    await Promise.race([now.pc.stop(), rest(1500)]).catch(() => {})
  }

  // Plays a recipe on a fresh copy of a computer and waits until the screen shows the proof again.
  // empty: with an empty file instead of the old one, then the proof should not come; patience: how long to wait after the last step
  async replay(kept, steps, { empty = false, patience = 60 } = {}) {
    this.replaying = true
    const pc = await computer({ disk: kept.disk, floppy: this.floppy(empty) }),
      began = Date.now()
    let after = null,
      best = 1,
      loud = 1
    const { n, name } = this.log.found
    this.log.now = { n, name, again: true, empty }
    let looks = 0
    const eye = setInterval(() => {
      if (looks++ % 4 === 0) fs.writeFileSync(path.join(this.out, 'now.png'), pc.picture())
      const u = unlike(pc.frame(), kept.frame)
      best = Math.min(best, u)
      if (after === null && u < kept.near) after = (Date.now() - began) / 1000
    }, 250)
    const waits = async seconds => {
      for (let s = seconds; s > 0 && after === null; s -= 0.25) await rest(250)
    }
    await pc.until(prompt)
    await rest(300)
    for (const s of steps) {
      if (s.type) await pc.type(enter(s.type))
      if (s.press) await pc.press(s.press)
      await waits(Math.min(60, Math.max(0.3, +s.wait || 1)))
    }
    await waits(patience)
    if (after !== null && kept.heard) {
      await rest(3500)
      loud = pc.sound().now
    }
    clearInterval(eye)
    const screen = clean(pc.text()).trim()
    await pc.stop().catch(() => {})
    this.replaying = false
    this.log.now = null
    return { after, alike: 100 - best * 100, silent: loud < QUIET, screen }
  }
}

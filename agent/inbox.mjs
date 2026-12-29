// The files that wait for the agent. Every one has a drawer of its own in inbox/, under a number only its owner knows:
//   file.json        name, size, when it was left, and its id in Box if it came from there
//   THE FILE         as it was, with its old date
//   night/           what the agent made of it: log.json, pictures, disk.img.gz
//   done             written when its night is over
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'

export const ROOT = new URL('../', import.meta.url).pathname
export const INBOX = process.env.INBOX || path.join(ROOT, 'inbox')
export const MOST = 1_400_000 // what fits on a floppy disk
fs.mkdirSync(INBOX, { recursive: true })

export const at = (id, ...file) => path.join(INBOX, id, ...file)
export const has = (id, ...file) => fs.existsSync(at(id, ...file))
export const read = (id, file = 'file.json') => {
  try {
    return JSON.parse(fs.readFileSync(at(id, file)))
  } catch {
    return null
  }
}
export const note = (id, x) => fs.writeFileSync(at(id, 'file.json'), JSON.stringify(x))
export const all = () => fs.readdirSync(INBOX).filter(id => has(id, 'file.json'))
export const waiting = () =>
  all()
    .filter(id => !has(id, 'done'))
    .sort((a, b) => (read(a).left < read(b).left ? -1 : 1))

export function lay(title, data, saved, more = {}) {
  const id = crypto.randomBytes(12).toString('base64url'),
    name =
      path
        .basename(title)
        .replace(/[^\w.\- ]/g, '_')
        .slice(0, 60) || 'FILE'
  const date = new Date(+saved || saved || Date.now())
  fs.mkdirSync(at(id))
  fs.writeFileSync(at(id, name), data)
  if (+date) fs.utimesSync(at(id, name), date, date)
  note(id, { name, title, size: data.length, left: new Date().toISOString(), ...more })
  return id
}

// what the model has cost today, so that a day with many visitors does not eat the nights
const PURSE = path.join(INBOX, 'spent.json'),
  today = () => new Date().toISOString().slice(0, 10)
export function spent(more = 0) {
  let p = {}
  try {
    p = JSON.parse(fs.readFileSync(PURSE))
  } catch {}
  if (p.day !== today()) p = { day: today(), dollars: 0 }
  p.dollars += more
  if (more) fs.writeFileSync(PURSE, JSON.stringify(p))
  return p.dollars
}

// one shift at a time
const LOCK = path.join(INBOX, 'shift.pid')
export function busy() {
  try {
    process.kill(+fs.readFileSync(LOCK, 'utf8'), 0)
    return true
  } catch {
    return false
  }
}
export function lock() {
  if (busy()) return false
  fs.writeFileSync(LOCK, String(process.pid))
  process.on('exit', () => fs.rmSync(LOCK, { force: true }))
  return true
}

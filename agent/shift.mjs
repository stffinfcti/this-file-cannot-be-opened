// The night shift. The Sprite is asleep until Fly wakes it at three; then this takes the files that wait, one after the other,
// lets the agent work on each, lays the results where their owners look for them, and lets the Sprite sleep again.
//   node agent/shift.mjs          everything that waits, within tonight's limits
//   node agent/shift.mjs ID       one file, now
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import * as box from './box.mjs'
import { carry } from '../web/js/carry.js'

const ROOT = new URL('../', import.meta.url).pathname, INBOX = path.join(ROOT, 'inbox'), HOME = process.env.HOME_URL || ''
const LIMIT = { files: +(process.env.FILES || 6), money: +(process.env.MONEY || 2.5), each: +(process.env.BUDGET || .7), minutes: 40, days: 7, nights: 3, bytes: 1_400_000 }
const only = process.argv[2], now = () => new Date().toISOString()
const say = (...a) => console.log(now().slice(11, 19), ...a)
const read = (id, file = 'file.json') => JSON.parse(fs.readFileSync(path.join(INBOX, id, file)))
const write = (id, x) => fs.writeFileSync(path.join(INBOX, id, 'file.json'), JSON.stringify(x))
const has = (id, file) => fs.existsSync(path.join(INBOX, id, file))
const ids = () => fs.readdirSync(INBOX).filter(d => has(d, 'file.json'))

fs.mkdirSync(INBOX, { recursive: true })
const LOCK = path.join(INBOX, 'shift.pid')
if (fs.existsSync(LOCK)) { try { process.kill(+fs.readFileSync(LOCK, 'utf8'), 0); console.log('the shift is already on'); process.exit(0) } catch {} }
fs.writeFileSync(LOCK, String(process.pid)); process.on('exit', () => fs.rmSync(LOCK, { force: true }))

// a visitor's file stays for a week after its night, then nothing of it is left here
for (const id of ids()) if (has(id, 'done') && Date.now() - fs.statSync(path.join(INBOX, id, 'done')).mtimeMs > LIMIT.days * 864e5) { fs.rmSync(path.join(INBOX, id), { recursive: true }); say('its week is over, removed:', id) }

const boxed = await box.there(); let desk = null
if (boxed && !only) {
  desk = await box.folder(box.FOLDER); const items = await box.list(desk), names = new Set(items.map(x => x.name)), known = new Set(ids().map(id => read(id).box).filter(Boolean))
  for (const f of items) {
    if (f.type !== 'file' || f.name === box.HELP || known.has(f.id) || names.has(f.name + ', open') || names.has(f.name + ', still closed')) continue
    if (f.size > LIMIT.bytes) { say('too big for a floppy disk:', f.name); continue }
    const id = crypto.randomBytes(12).toString('base64url'), dir = path.join(INBOX, id), name = f.name.replace(/[^\w.\- ]/g, '_').slice(0, 60)
    fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, name), await box.take(f.id)); const saved = new Date(f.content_modified_at || Date.now()); fs.utimesSync(path.join(dir, name), saved, saved)
    write(id, { name, title: f.name, size: f.size, left: now(), box: f.id }); say('from Box:', f.name)
  }
}

let money = 0, nights = 0
const queue = only ? [only] : ids().filter(id => !has(id, 'done')).sort((a, b) => read(a).left < read(b).left ? -1 : 1)
say(queue.length, queue.length === 1 ? 'file waits' : 'files wait')
for (const id of queue) {
  if (nights >= LIMIT.files || money >= LIMIT.money) { say('enough for one night, the rest stays for tomorrow'); break }
  const file = read(id), dir = path.join(INBOX, id), out = path.join(dir, 'night'); fs.rmSync(out, { recursive: true, force: true }); nights++
  say('on the bench:', id, file.name.split('.').pop())
  const code = await night(path.join(dir, file.name), out, Math.min(LIMIT.each, LIMIT.money - money)); let log = null; try { log = read(id, 'night/log.json') } catch {}
  money += log?.cost || 0
  if (!log?.done) {          // the model or the bench broke down: the file keeps its place in the queue, but not for ever
    file.broken = (file.broken || 0) + 1; write(id, file); say('  broken off, code', code)
    if (file.broken < LIMIT.nights) { if (code === 3) { say('the model has no time left tonight'); break } continue }
  }
  fs.writeFileSync(path.join(dir, 'done'), now()); say('  ', log?.kept ? 'open: ' + log.kept.name : 'still closed', '$' + (log?.cost || 0).toFixed(2))
  if (file.box) await home(id, file, log).catch(e => { say('  Box did not take it:', e.message); fs.rmSync(path.join(dir, 'done'), { force: true }) })
}
say('good night,', nights, nights === 1 ? 'file' : 'files', '$' + money.toFixed(2))

function night(file, out, budget) {
  return new Promise(done => {
    fs.mkdirSync(out, { recursive: true }); const words = fs.openSync(path.join(out, 'words.txt'), 'w')
    const p = spawn(process.execPath, [path.join(ROOT, 'agent/night.mjs'), file], { cwd: ROOT, stdio: ['ignore', words, words], env: { ...process.env, OUT: out, BUDGET: String(budget), PRIVATE: '1', CONTROLS: process.env.CONTROLS || '1', TRIES: process.env.TRIES || '10' } })
    const late = setTimeout(() => p.kill('SIGKILL'), LIMIT.minutes * 60000); p.on('exit', code => { clearTimeout(late); done(code) })
  })
}

// back into the owner's Box: a folder beside the old file, with the screen, the notes and the whole computer in one page
async function home(id, file, log) {
  desk ??= await box.folder(box.FOLDER)
  const open = !!log?.kept, place = await box.folder(`${file.title}, ${open ? 'open' : 'still closed'}`, desk), at = f => path.join(INBOX, id, f)
  if (open) {
    await box.lay(place, 'The screen.png', fs.readFileSync(at('night/opened.png')))
    const st = fs.statSync(at(file.name)), part = async p => new Uint8Array(fs.readFileSync(path.join(ROOT, 'web', p)))
    const html = await carry({ name: file.name, bytes: new Uint8Array(fs.readFileSync(at(file.name))), saved: st.mtimeMs, colour: '#a3240f', front: 'front1995', steps: log.kept.recipe.map(s => ({ ...s, type: s.type?.replaceAll('\\n', '\n') })), by: log.kept.name, disk: new Uint8Array(zlib.gunzipSync(fs.readFileSync(at('night/disk.img.gz')))) }, part)
    await box.lay(place, 'The computer.html', html)
  }
  await box.lay(place, 'The notes.txt', notes(id, file, log)); say('   back in Box:', `${file.title}, ${open ? 'open' : 'still closed'}`)
}
function notes(id, file, log) {
  const k = log?.kept, line = s => String(s || '').replace(/\s+/g, ' ').trim(), tries = (log?.attempts || []).filter(t => t.phase !== 'recipe'), out = [file.title, '']
  if (k) out.push(`It is open. ${line(k.proof)}`, '', 'The computer.html is the whole computer with your file in it. Save it and open it in any browser, it needs no internet.', '', `Opened by: ${k.name}`, ...k.programs.map(p => `Program from: ${p.url}`), k.permission ? `Its makers say: "${k.permission.words}"` : 'Its makers do not say that it may be passed on, so keep this computer to yourself.', '', 'How to do it by hand, on any PC with DOS, with the file on a floppy disk in drive A:', ...k.recipe.flatMap(s => s.type ? s.type.replaceAll('\\n', '\n').split('\n').filter(Boolean).map(l => '   ' + l) : s.press ? [`   (press ${s.press})`] : []))
  else out.push('It is still closed.', line(log?.done?.gave_up))
  if (tries.length) out.push('', 'What was tried:', ...tries.map(t => `   ${t.name}: ${t.result === 'opened' ? 'could.' : 'could not.'} ${line(t.why)}`))
  if (log?.done?.learned) out.push('', `Learned: ${line(log.done.learned)}`)
  if (!k) out.push('', 'To let the agent try again, delete this folder.')
  if (HOME) out.push('', `See it on the page: ${HOME}/#night=${id}`)
  return out.join('\r\n') + '\r\n'
}

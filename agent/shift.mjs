// The shift. It takes the files that wait, one after the other, and lets the agent work on each.
//   node agent/shift.mjs          the night: first looks into the Box folder, then takes everything that waits
//   node agent/shift.mjs day      a visitor has just left a file: starts right away, as long as today's money lasts
//   node agent/shift.mjs ID       this one file, now
// At night the Sprite is asleep until Fly wakes it at three. When the last file is done it goes back to sleep.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { spawn, spawnSync } from 'node:child_process'
import * as box from './box.mjs'
import { ROOT, MOST, at, has, read, note, all, waiting, lay, spent, lock } from './inbox.mjs'
import { carry } from '../web/js/carry.js'

const env = process.env,
  HOME = env.HOME_URL || '',
  task = process.argv[2] || 'night',
  day = task === 'day'
const LIMIT = {
  files: +(env.FILES || 6),
  night: +(env.MONEY || 2.5),
  day: +(env.DAY_MONEY || 2.5),
  each: +(env.BUDGET || 0.7),
  minutes: 40,
  days: 7,
  tries: 3,
}
const say = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a)

if (!lock()) {
  say('a shift is on already')
  process.exit(0)
}
// a Sprite falls asleep when nobody is looking at it; while the agent works it must not
const awake = (...how) => spawnSync('sprite-env', ['keep-awake', ...how], { stdio: 'ignore' })
process.on('exit', () => awake('--release'))

if (task === 'night') {
  tidy()
  await fromBox().catch(e => say('nothing from Box tonight:', e.message))
}
const seen = new Set(),
  next = () => (day || task === 'night' ? waiting().find(id => !seen.has(id)) : seen.size ? null : task)
let dollars = 0
for (let id; (id = next());) {
  if (day ? spent() >= LIMIT.day : seen.size >= LIMIT.files || dollars >= LIMIT.night) {
    say('enough for now, the rest waits for the next night')
    break
  }
  seen.add(id)
  awake('--for', '45m')
  const result = await work(id)
  dollars += result.cost
  spent(result.cost)
  if (result.tired) {
    say('the model has no time left')
    break
  }
}
say(seen.size, seen.size === 1 ? 'file,' : 'files,', '$' + dollars.toFixed(2))

// a visitor's file stays for a week after its night, then nothing of it is left here.
// What came from the owner's Box stays, because the notes in Box point to its page.
function tidy() {
  for (const id of all()) {
    if (read(id)?.box || !has(id, 'done') || Date.now() - fs.statSync(at(id, 'done')).mtimeMs < LIMIT.days * 864e5) continue
    fs.rmSync(at(id), { recursive: true })
    say('its week is over, removed:', id)
  }
}

// takes every file out of the folder that has not been here before
async function fromBox() {
  if (!(await box.there())) return
  const items = await box.list(await box.folder(box.FOLDER)),
    names = new Set(items.map(x => x.name))
  const known = new Set(
    all()
      .map(id => read(id).box)
      .filter(Boolean),
  )
  for (const f of items) {
    const been = known.has(f.id) || names.has(f.name + ', open') || names.has(f.name + ', still closed')
    if (f.type !== 'file' || f.name === box.HELP || been) continue
    if (f.size > MOST) say('too big for a floppy disk:', f.name)
    else (lay(f.name, await box.take(f.id), f.content_modified_at, { box: f.id }), say('from Box:', f.name))
  }
}

async function work(id) {
  const file = read(id),
    out = at(id, 'night')
  let log = read(id, 'night/log.json'),
    cost = 0
  if (!log?.done) {
    // (when the night is over already, only the way back into Box is missing)
    fs.rmSync(out, { recursive: true, force: true })
    fs.mkdirSync(out)
    say('on the bench:', id, path.extname(file.name))
    const code = await night(at(id, file.name), out)
    log = read(id, 'night/log.json')
    cost = log?.cost || 0
    if (!log?.done) {
      // the model or the bench broke down: the file keeps its place, but not for ever
      file.broken = (file.broken || 0) + 1
      note(id, file)
      say('  broken off, code', code)
      if (file.broken < LIMIT.tries) return { cost, tired: code === 3 }
    }
  }
  say('  ', log?.kept ? 'open: ' + log.kept.name : 'still closed', '$' + cost.toFixed(2))
  try {
    if (file.box) await toBox(id, file, log)
    fs.writeFileSync(at(id, 'done'), new Date().toISOString())
  } catch (e) {
    say('  Box did not take it:', e.message)
  }
  return { cost }
}

function night(file, out) {
  return new Promise(done => {
    const words = fs.openSync(path.join(out, 'words.txt'), 'w')
    const p = spawn(process.execPath, [path.join(ROOT, 'agent/night.mjs'), file], {
      cwd: ROOT,
      stdio: ['ignore', words, words],
      env: { ...env, OUT: out, BUDGET: String(LIMIT.each), PRIVATE: '1', CONTROLS: env.CONTROLS || '1', TRIES: env.TRIES || '10' },
    })
    const late = setTimeout(() => p.kill('SIGKILL'), LIMIT.minutes * 60000)
    p.on('exit', code => (clearTimeout(late), done(code)))
  })
}

// Back into the owner's Box: a folder beside the old file, with the screen, the notes and the whole computer in one page.
async function toBox(id, file, log) {
  const k = log?.kept,
    name = `${file.title}, ${k ? 'open' : 'still closed'}`,
    place = await box.folder(name, await box.folder(box.FOLDER))
  if (k) {
    const part = async p => new Uint8Array(fs.readFileSync(path.join(ROOT, 'web', p)))
    const html = await carry(
      {
        name: file.name,
        bytes: new Uint8Array(fs.readFileSync(at(id, file.name))),
        saved: fs.statSync(at(id, file.name)).mtimeMs,
        colour: '#5a2384',
        front: 'front1995',
        by: k.name,
        steps: k.recipe.map(s => ({ ...s, type: s.type?.replaceAll('\\n', '\n') })),
        disk: new Uint8Array(zlib.gunzipSync(fs.readFileSync(at(id, 'night/disk.img.gz')))),
      },
      part,
    )
    await box.lay(place, 'The screen.png', fs.readFileSync(at(id, 'night/opened.png')))
    await box.lay(place, 'The computer.html', html)
  }
  await box.lay(place, 'The notes.txt', letter(id, file, log))
  say('   back in Box:', name)
}

function letter(id, file, log) {
  const k = log?.kept,
    line = s =>
      String(s || '')
        .replace(/\s+/g, ' ')
        .trim(),
    out = [file.title, '']
  if (k) {
    out.push(`It is open. ${line(k.proof)}`, '')
    if (k.replay.empty)
      out.push('The same computer got an empty file of the same name, and the picture did not come. So it comes from yours.', '')
    out.push('The computer.html is the whole computer with your file in it. Save it and open it in any browser, it needs no internet.', '')
    out.push(`Opened by: ${k.name}`, ...k.programs.map(p => `Program from: ${p.url}`))
    out.push(
      k.permission
        ? `Its makers say: "${k.permission.words}"`
        : 'Its makers do not say that it may be passed on, so keep this computer to yourself.',
    )
    out.push('', 'How to do it by hand, on any PC with DOS, with the file on a floppy disk in drive A:')
    for (const s of k.recipe) {
      if (s.type) for (const l of s.type.replaceAll('\\n', '\n').split('\n')) l && out.push('   ' + l)
      if (s.press) out.push(`   (press ${s.press})`)
    }
  } else out.push('It is still closed.', line(log?.done?.gave_up))
  const tries = log?.attempts || []
  if (tries.length) out.push('', 'What was tried:')
  for (const t of tries) out.push(`   ${t.name}: ${t.result === 'opened' ? 'could.' : 'could not.'} ${line(t.why)}`)
  if (log?.done?.learned) out.push('', `Learned: ${line(log.done.learned)}`)
  if (!k) out.push('', 'To let the agent try again, delete this folder.')
  if (HOME) out.push('', `See it on the page: ${HOME}/#night=${id}`)
  return out.join('\r\n') + '\r\n'
}

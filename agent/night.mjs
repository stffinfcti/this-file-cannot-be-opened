// One night at the bench. One file nobody can open any more, and an agent that has until the morning.
//   node agent/night.mjs FILE [NOTE]
// NOTE is a text that came with the file. It stays sealed: the agent is only told that it exists, and it is opened at the end
// to compare it with the screen. Everything that happens is written into OUT (or keep/FILE): log.json, the last picture of every
// computer, and the disk of the one that could.
import fs from 'node:fs'
import path from 'node:path'
import { ask, image } from './mind.mjs'
import { Bench } from './bench.mjs'
import { tools, described } from './tools.mjs'
import { remember, write } from './notebook.mjs'
import { system, first, facts, kind } from './words.mjs'
import { short } from '../web/js/fat.js'

const [, , FILE, NOTE] = process.argv, env = process.env
const id = path.basename(FILE).toLowerCase().replace(/[^a-z0-9]+/g, '-')
const out = env.OUT || path.join(env.KEEP || 'keep', id)
const mine = !!env.PRIVATE // the file belongs to somebody: nothing of its content goes into the notebook
const limits = { tries: +(env.TRIES || 14), others: +(env.CONTROLS || 3), dollars: +(env.BUDGET || 3), turns: 90 }

const saved = fs.statSync(FILE).mtime
const file = { name: path.basename(FILE), short: short(path.basename(FILE)).filter(Boolean).join('.'), bytes: fs.readFileSync(FILE), saved, date: saved.toISOString().slice(0, 10) }
const note = NOTE ? fs.readFileSync(NOTE, 'latin1').slice(0, 2500) : ''

// one night per file at a time: two of them would write into the same log
fs.mkdirSync(out, { recursive: true })
const lock = path.join(out, 'pid')
if (fs.existsSync(lock) && alive(+fs.readFileSync(lock, 'utf8'))) {
  console.log('somebody is already working on this file')
  process.exit(1)
}
fs.writeFileSync(lock, String(process.pid))
process.on('exit', () => fs.rmSync(lock, { force: true }))
function alive(pid) {
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

const began = Date.now(), clock = () => Math.round((Date.now() - began) / 1000)
const say = (...a) => console.log(String(clock()).padStart(4) + 's', ...a)
const line = (s, most) => String(s).replace(/\s+/g, ' ').slice(0, most)
const log = { file: file.name, size: file.bytes.length, date: file.date, began: new Date().toISOString(), note, steps: [], attempts: [], cost: 0, tokens: [0, 0, 0] }
const save = () => fs.writeFileSync(path.join(out, 'log.json'), JSON.stringify(log, null, 1))

const bench = new Bench(file, out, log)
const night = { file, note, out, log, bench, limits, say, clock, phase: 'search', kept: null, done: null, others: 0 }
const table = tools(night), spec = described(table)

// an old program can bring down the whole computer; that is a result, not the end of the night
process.on('uncaughtException', e => {
  if (!bench.now && !bench.replaying) throw e
  if (bench.now) bench.now.crashed = line(e.message, 120)
  say('  the computer broke down:', line(e.message, 120))
})

// what earlier nights taught, as far as it sounds like this file; without the notebook the night begins with an empty head
say(facts(file).split('\n')[0])
log.remembered = env.FORGET ? [] : await remember(kind(file, mine), 6).catch(e => (say('  no notebook tonight:', e.message), []))
log.remembered = log.remembered.filter(n => n.near > 0.3)
for (const n of log.remembered) say('  remembered:', n.near, line(n.text, 160))

const talk = [
  { role: 'system', content: system(limits.tries) },
  { role: 'user', content: first(file, note, log.remembered) },
]
for (let turn = 0; turn < limits.turns && !night.done; turn++) {
  if (log.cost > limits.dollars) {
    await stop('the money for this file was used up')
    break
  }
  let said
  try {
    said = await ask(talk, { tools: spec, room: 900 })
  } catch (e) {
    say(e.message)
    await stop('the night broke off')
    if (!log.kept) {
      log.broke = line(e.message, 300) // nothing is proven yet: the file waits for another night
      save()
      process.exit(3)
    }
    break
  }
  log.cost += said.cost
  said.tokens.forEach((n, i) => (log.tokens[i] += n))
  if (said.text) say('·', line(said.text, 300))
  talk.push(said.message)
  if (!said.calls.length) talk.push({ role: 'user', content: 'Go on with one of your tools.' })
  for (const call of said.calls) {
    if (night.done) break
    await use(call, said.text)
  }
  if (turn % 8 === 7) shorten()
}
if (!night.done) await stop('the night was over')
log.done = night.done
log.seconds = clock()
delete log.now
delete log.thought
save()
await learn()
say(line(JSON.stringify(log.done), 700), 'cost $' + log.cost.toFixed(4))
process.exit(0)

async function use(call, thought) {
  const name = call.function.name
  let a = {}, got
  try {
    a = JSON.parse(call.function.arguments || '{}')
  } catch {}
  say('>', name, JSON.stringify(a).slice(0, 200))
  log.thought = thought
  save()
  try {
    got = table[name] ? await table[name].run(a) : { text: 'no such tool' }
  } catch (e) {
    got = { text: 'That did not work: ' + e.message }
  }
  say('<', line(got.text, 240))
  log.steps.push({ at: clock(), thought, did: name, with: a, got: got.text.slice(0, 900) })
  save()
  talk.push({ role: 'tool', tool_call_id: call.id, content: got.text })
  if (got.image) talk.push({ role: 'user', content: [{ type: 'text', text: 'The screen:' }, image(got.image)] })
}

// What lies far back is not needed word for word any more. It is shortened in one go now and then, not at every turn,
// so that the model can keep the rest of the talk in its cache.
function shorten() {
  for (const m of talk.slice(2, -6)) {
    if (Array.isArray(m.content)) m.content = '(an older picture of the screen)'
    else if (m.role === 'tool' && m.content.length > 700) m.content = m.content.slice(0, 500) + ' [...] (shortened; look again if you need the rest)'
  }
}

// the night ends without the agent: what is proven stays proven
async function stop(why) {
  await bench.close('failed', why, false)
  night.done = log.kept ? { opened: true, learned: '' } : { gave_up: why[0].toUpperCase() + why.slice(1) + '.' }
}

// The notebook gets what was learned, and every failure, so that the next night does not have to repeat it.
async function learn() {
  const page = mine ? path.basename(path.dirname(path.resolve(out))) : id, what = kind(file, mine), date = new Date().toISOString().slice(0, 10), k = log.kept
  const notes = []
  if (log.done.learned) notes.push({ _id: `${page}/learned`, text: log.done.learned, date })
  if (k) {
    const typed = mine ? '' : ' What to type: ' + k.recipe.map(s => s.type || `(${s.press})`).join(' ').replace(/\s+/g, ' ')
    notes.push({ _id: `${page}/open`, text: `${k.name} opens ${what}. It comes from ${k.programs.map(p => p.url).join(' and ')}. Expanded memory ${k.setup.ems ? 'on' : 'off'}, mouse ${k.setup.mouse ? 'on' : 'off'}.${typed}`, date })
  }
  for (const t of log.attempts) if (t.result === 'failed' && !t.cut) notes.push({ _id: `${page}/${t.n}`, text: `${t.name} did not open ${what}.${mine ? '' : ' ' + t.why}`, date })
  await write(notes).then(
    () => say(`  ${notes.length} notes in the notebook`),
    e => say('  the notebook did not take it:', e.message),
  )
}

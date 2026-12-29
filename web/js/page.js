// The page: a photograph of a computer with a living one inside its tube.
import { volume, loud } from './sound.js'
import { machine, follow, rest } from './machine.js'
import { load, old, hard, partsFor } from './parts.js'
import { carry } from './carry.js'
import { Tube } from './tube.js'
import { floppy } from './fat.js'
import { unlike, SAME } from './same.js'
import { night, shelf } from './below.js'
import { yours, fromNight, OWN } from './yours.js'

const $ = s => document.querySelector(s)
const stage = $('#stage'),
  set = $('#set'),
  film = $('#film'),
  still = $('#still'),
  glow = $('#glow'),
  head = $('#head'),
  lead = $('#lead'),
  acts = $('#acts'),
  note = $('#note')
// a copy of this page on GitHub has no Sprite behind it: no agent, and nobody who can fetch the report of 1990 from Microsoft
const live = !location.hostname.endsWith('github.io')
const SHELF = (await (await fetch('files/shelf.json')).json()).filter(f => live || typeof f.path === 'string')
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches,
  touch = matchMedia('(pointer: coarse)').matches

let file = null,
  m = null,
  tube = null,
  shape = '',
  on = 0,
  onTarget = 0,
  picture = null,
  turn = 0,
  seen = true
const big = { el: $('#big'), cv: $('#big canvas'), open: false }

// ---- the photograph always fills the stage, and the computer always stays in sight
function fit() {
  const w = stage.clientWidth,
    h = stage.clientHeight,
    now = w / h < 0.95 ? 'tall' : 'wide',
    ratio = now === 'wide' ? 1.6 : 1 / 1.9
  const W = Math.max(w, h * ratio),
    H = W / ratio
  Object.assign(set.style, {
    width: W + 'px',
    height: H + 'px',
    left: (w - W) * (now === 'wide' ? 0.78 : 0.5) + 'px',
    top: (h - H) * (now === 'wide' ? 0.34 : 0.7) + 'px',
  })
  if (now !== shape) {
    shape = now
    stage.dataset.shape = now
    if (file) dress()
  }
}
addEventListener('resize', fit)

const pic = (name, id = file.id) => `pic/${id}-${shape}${name}`
async function dress() {
  // hang the right photograph and lay the tube over its glass
  const my = ++turn
  document.documentElement.style.setProperty('--c', file.colour)
  document.documentElement.style.setProperty('--on', file.ink || '#fff')
  const map = await (await fetch(pic('.json'))).json()
  if (my !== turn) return
  still.src = stage.matches('.closed, .waits') ? pic('-disk.jpg') : pic('.jpg')
  glow.style.backgroundImage = `url(${pic('-glow.jpg')})`
  const last = $('#tube'),
    cv = last.cloneNode()
  last.replaceWith(cv)
  tube = new Tube(cv, map)
  picture && tube.picture(picture)
  const [x0, y0, x1, y1] = tube.box
  Object.assign(cv.style, { left: x0 * 100 + '%', top: y0 * 100 + '%', width: (x1 - x0) * 100 + '%', height: (y1 - y0) * 100 + '%' })
  cv.addEventListener('click', takeOver)
  const photo = new Image()
  photo.src = pic('.jpg')
  photo
    .decode()
    .then(() => my === turn && tube.photo(photo))
    .catch(() => {})
  if (file.film && shape === 'wide') film.src = `film/${file.id}-wide.mp4` // a phone shows the finished computer at once
}

// ---- the picture on the glass, and the light it throws on the plastic
let before = performance.now()
function paint(now) {
  const dt = Math.min(50, now - before)
  before = now
  on += Math.max(-dt / 160, Math.min(dt / 760, onTarget - on))
  if (m && !m.dead && seen) {
    const p = m.screen.draw()
    if (p) {
      picture = p
      tube?.picture(p)
      big.open && enlarge(p)
    }
  }
  if (tube && seen) {
    tube.on = on
    tube.draw()
    const a = tube.avg.map(x => Math.round(255 * Math.min(1, x * on * 1.7) ** (1 / 2.2)))
    glow.style.backgroundColor = `rgb(${a})`
  }
  requestAnimationFrame(paint)
}
new IntersectionObserver(
  ([e]) => {
    seen = e.isIntersecting
    if (m && !m.held) seen ? m.go() : m.pause()
  },
  { threshold: 0.02 },
).observe(stage)
document.addEventListener('visibilitychange', () => {
  if (m && !m.held) document.hidden || !seen ? m.pause() : m.go()
})

// ---- words
async function say(text) {
  if (lead.innerHTML === text) return
  lead.classList.add('gone')
  await rest(calm ? 0 : 200)
  lead.innerHTML = text
  lead.classList.remove('gone')
}
async function headline(text, clear) {
  // a broken headline becomes readable, step by step
  if (!clear) {
    head.className = 'r50'
    head.textContent = text
    return
  }
  for (const r of calm ? [''] : ['r50', 'r35', 'r20', '']) {
    head.className = r
    head.textContent = text
    await rest(130)
  }
}
const button = (label, act, kind = 'second') =>
  Object.assign(document.createElement('button'), { className: kind, textContent: label, onclick: act })
function offer(...list) {
  acts.replaceChildren(...list)
  acts.classList.toggle('gone', !list.length)
}

// ---- from a closed file to an open one
export async function show(f, { straight = false } = {}) {
  m?.off()
  m = null
  picture = null
  on = onTarget = 0
  file = f
  hands(false)
  stage.className = straight && !f.film ? 'building' : 'closed'
  note.hidden = $('#full').hidden = $('#loud').hidden = true
  film.style.opacity = 0
  headline(f.closed || 'This file cannot be opened.')
  lead.innerHTML = f.lead
  offer(
    ...(straight
      ? []
      : [button('Build the computer that can', build, 'main'), button('Open a file of mine', () => $('#yours').scrollIntoView())]),
  )
  await dress()
  partsFor(f.disk).catch(() => {})
  f.path && old(f.path).catch(() => {})
  load(pic('.jpg')).catch(() => {})
  night(f, w => {
    stage.scrollIntoView()
    note.hidden = true
    offer()
    start(f, w)
  })
  shelf(
    SHELF,
    SHELF.find(x => x.id === f.id),
    x => {
      stage.scrollIntoView()
      show(x)
    },
  )
  if (straight) build()
}

async function build() {
  const f = file
  offer()
  stage.classList.replace('closed', 'building')
  await filmed(f, () => start(f))
}
// from the photograph of the disk to that of the computer, through the film if there is one. nearly: called when the last part is on its way
async function filmed(f, nearly = () => {}) {
  const next = load(pic('.jpg')).then(() => {
    still.src = pic('.jpg')
  })
  if (f.film && shape === 'wide' && !calm && (await rolling())) {
    const ended = new Promise(r => film.addEventListener('ended', r, { once: true }))
    film.style.opacity = 1
    for (const [t, s] of f.says || []) setTimeout(() => file === f && stage.classList.contains('building') && say(s), t * 1000)
    await rest(Math.max(0, (film.duration - 1.1) * 1000))
    nearly()
    await ended
    await next
    await rest(60)
    film.style.opacity = 0
  } else {
    await next
    nearly()
  }
}
// the film of the building; when it does not come (a slow line, a phone that saves power) the computer simply stands there
async function rolling() {
  film.currentTime = 0
  film.muted = !loud
  film.volume = 0.8
  const began = new Promise(r => film.addEventListener('playing', () => r(true), { once: true }))
  return Promise.race([
    film.play().then(
      () => began,
      () => false,
    ),
    rest(6000).then(() => false),
  ])
}

async function start(f, wrong = null) {
  const c = wrong || f
  let mine
  try {
    const bytes = f.bytes || (await old(f.path))
    mine = await machine({ parts: await partsFor(c.disk), floppy: floppy([{ path: f.name, data: bytes, date: new Date(f.saved) }]) })
  } catch (e) {
    console.warn(e)
    if (file !== f) return
    say('A part of this computer did not arrive.')
    return offer(button('Try again', () => (offer(), start(f, wrong)), 'main'))
  }
  if (stage.classList.contains('closed')) {
    await load(pic('.jpg')).catch(() => {})
    still.src = pic('.jpg')
  } // switched on without having been built before
  if (file !== f) return mine.off()
  m?.off()
  m = mine
  picture = null
  stage.classList.remove('building', 'closed')
  stage.classList.add('on')
  onTarget = 1
  $('#full').hidden = $('#loud').hidden = false
  if (wrong) {
    headline('This is the wrong computer.')
    say(wrong.says)
    if (await follow(m, wrong.steps)) offer(button('Back to the right one', () => again(f), 'main'))
    return
  }
  const goal = f.proof && (await shot(f.proof))
  if (goal) watch(f, mine, goal)
  const all = await follow(m, f.steps, s => {
    if (s.open) headline('This file is open.', true)
    if (s.say) say(s.say)
  })
  if (!goal && all) opened(f)
}

// the page checks itself: does the visitor's screen show what the agent's screen showed?
async function watch(f, mine, goal) {
  for (let calm = 0; !mine.dead && calm < 5;) {
    await rest(160)
    calm = picture && unlike(picture, goal) < SAME ? calm + 1 : 0
  }
  if (mine.dead) return
  await rest(600)
  if (!f.play) {
    mine.held = true
    mine.pause()
  }
  opened(f)
}

function opened(f) {
  if (head.textContent !== 'This file is open.') headline('This file is open.', true)
  if (f.sealed) {
    say(f.sealed.before)
    note.innerHTML = `<pre>${f.sealed.text}</pre><small>${f.sealed.after}</small>`
    note.hidden = false
  } else if (f.done) say((touch && f.touch) || f.done)
  if (f.play) hands(true)
  offer(
    ...(f.wrong
      ? [
          button(
            f.wrong.label,
            () => {
              note.hidden = true
              offer()
              start(f, f.wrong)
            },
            'main',
          ),
        ]
      : []),
    ...nextButtons(),
  )
}
const nextButtons = () => [
  ...(typeof file.disk === 'string' ? [button('Keep this computer', keep)] : []),
  ...(file.night ? [button('How it got there', () => $('#night').scrollIntoView())] : []),
]

// the whole computer as one page to take home; it is put together here and works without this site
async function keep(e) {
  const f = file,
    b = e.target,
    was = b.textContent
  b.disabled = true
  b.textContent = 'Packing it up'
  const html = await carry({ ...f, bytes: f.bytes || (await old(f.path)), disk: await hard(f.disk) }, load)
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }))
  a.download = f.name + '.html'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 9000)
  b.textContent = `${was} (${(html.length / 1e6).toFixed(1)} MB)`
  b.disabled = false
}
function again(f) {
  note.hidden = true
  offer()
  headline('This file cannot be opened.')
  lead.innerHTML = f.lead
  start(f)
}

// ---- a file that is with the agent: the big computer shows what the one on the Sprite shows
const safe = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const many = (n, one, more) => `${n} ${n === 1 ? one : more}`

let fresh = null // the file this visitor has just given away
async function visit(id) {
  const ask = () =>
    fetch('api/file/' + id, { cache: 'no-store' })
      .then(r => r.json())
      .catch(() => null)
  const s = await ask()
  if (!s || s.error) return
  m?.off()
  m = null
  picture = null
  on = onTarget = 0
  hands(false)
  // whoever sees the file wait also sees how the first computer is built for it
  const early = s.state === 'waiting' || (fresh === id && s.state === 'working')
  let patience = fresh === id ? 4 : 0 // the agent needs a moment to wake up
  fresh = null
  const f = (file = { ...OWN, name: s.name, visit: id, film: early })
  stage.className = early ? 'visit waits' : 'visit'
  note.hidden = $('#full').hidden = $('#loud').hidden = true
  film.style.opacity = 0
  lead.innerHTML = ''
  offer()
  night(f)
  scrollTo({ top: 0, behavior: 'instant' })
  headline('This file cannot be opened. Yet.')
  head.className = 'r35'
  head.innerHTML = head.innerHTML.replace(' Yet', '<br>Yet')
  await dress()
  for (let now = early ? { ...s, state: 'waiting' } : s; file === f; now = (await ask()) || now) {
    if (now.state !== 'waiting' && stage.classList.contains('waits')) {
      stage.classList.remove('waits')
      say(`${safe(now.name)} is on the bench.`)
      await filmed(f)
      if (file !== f) return
      now = (await ask()) || now
    }
    if (now.kept || now.state === 'done') {
      await judged(f, id, now)
      while (now.state === 'working' && file === f) {
        await rest(4000)
        now = (await ask()) || now
        if (now.state === 'done' && file === f) night(f)
      }
      return
    }
    if (now.state === 'working') {
      say(now.thought ? `“${safe(now.thought)}”` : `The agent is looking at ${safe(now.name)}.`)
      acts.replaceChildren(tried(now))
      acts.classList.remove('gone')
      const p = now.now && (await shot(`api/file/${id}/now.png?${now.steps}-${Date.now()}`))
      if (file !== f) return
      if (p) {
        picture = p
        tube.picture(p)
      }
      onTarget = p ? 1 : 0
    } else {
      onTarget = 0
      say(
        `${safe(now.name)} is with the agent. ${now.soon || patience-- > 0 ? `${now.before > 0 ? many(now.before, 'file is', 'files are') + ' before it.' : 'It is next.'}` : 'It starts at three at night, New York time.'} Keep this link and come back whenever you like.`,
      )
      if (!acts.querySelector('button')) offer(copy())
    }
    await rest(1000)
  }
}
const copy = () =>
  button('Copy the link', e => {
    navigator.clipboard?.writeText(location.href)
    e.target.textContent = 'Copied'
  })
function tried(s) {
  // the computers of this night, the last one still running
  const l = document.createElement('ol')
  l.className = 'tried'
  for (const t of [...s.tries.filter(t => t.n !== s.now?.n), ...(s.now ? [s.now] : [])])
    l.append(
      Object.assign(document.createElement('li'), {
        innerHTML: `${safe(t.name)} <span>${t.result ? (t.result === 'opened' ? 'could' : 'could not') : t.empty ? 'with an empty file, to be sure' : t.again ? 'once more, from zero' : 'is trying'}</span>`,
      }),
    )
  return l
}
async function judged(f, id, s) {
  const p = await shot(`api/file/${id}/${s.kept ? 'opened' : 'try-' + s.tries.at(-1)?.n}.png`)
  if (file !== f) return
  if (p) {
    picture = p
    tube.picture(p)
    onTarget = 1
  }
  f.night = 'api/file/' + id
  f.kept = !!s.kept
  night(f)
  const how = button(s.kept ? 'How it got there' : 'What was tried', () => $('#night').scrollIntoView())
  if (!s.kept) {
    headline('This file is still closed.')
    head.className = 'r20'
    say(safe(s.gave_up || 'The agent found nothing that opens it.'))
    return offer(how)
  }
  headline('This file is open.', true)
  say(safe(s.kept.proof))
  offer(
    button('Switch it on', () => show(fromNight(id, s), { straight: true }), 'main'),
    how,
  )
}
async function shot(url) {
  try {
    const b = await createImageBitmap(await (await fetch(url)).blob()),
      c = new OffscreenCanvas(b.width, b.height).getContext('2d')
    c.drawImage(b, 0, 0)
    return { w: b.width, h: b.height, data: c.getImageData(0, 0, b.width, b.height).data }
  } catch {
    return null
  }
}

// ---- the visitor's own hands
function hands(yes) {
  m?.hands(yes)
  stage.classList.toggle('typing', yes)
}
function takeOver() {
  if (!m) return
  if (m.held) {
    m.held = false
    m.go()
  }
  hands(true)
  $('#tube').focus({ preventScroll: true })
  if (file.tap && touch) m.press(file.tap) // a phone has no space bar
}
addEventListener('pointerdown', e => {
  if (!e.target.closest('#tube, #big')) hands(big.open)
})

function enlarge(p) {
  const c = big.cv
  if (c.width !== p.w || c.height !== p.h) {
    c.width = p.w
    c.height = p.h
  }
  c.getContext('2d').putImageData(new ImageData(p.data.slice(), p.w, p.h), 0, 0)
  const k = Math.min(innerWidth / 4, innerHeight / 3)
  c.style.width = k * 4 + 'px'
  c.style.height = k * 3 + 'px'
}
$('#full').onclick = () => {
  big.open = true
  big.el.hidden = false
  takeOver()
  picture && enlarge(picture)
}
$('#loud').onclick = e => {
  volume(!loud)
  e.target.textContent = loud ? 'Sound on' : 'Sound off'
  e.target.setAttribute('aria-pressed', loud)
}
$('#small').onclick = () => {
  big.open = false
  big.el.hidden = true
  hands(false)
}

const wanted = () => live && /^#night=([\w-]{16})$/.exec(location.hash)?.[1]
addEventListener('hashchange', () => wanted() && visit(wanted()))
fit()
requestAnimationFrame(paint)
if (wanted()) visit(wanted())
else await show(SHELF.find(x => location.hash === '#' + x.id) || SHELF[0]) // .../#word begins with the report of 1990
shelf(
  SHELF,
  SHELF.find(x => x.id === file?.id && !file.visit),
  x => {
    stage.scrollIntoView()
    show(x)
  },
)
yours({
  shelf: SHELF,
  live,
  left: id => (fresh = id),
  open: f => {
    stage.scrollIntoView()
    show(f, { straight: true })
  },
})
document.body.dataset.ready = '1'
Object.assign(window, {
  still_: {
    get m() {
      return m
    },
    get tube() {
      return tube
    },
    get file() {
      return file
    },
    show,
    SHELF,
  },
})

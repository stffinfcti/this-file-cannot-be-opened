// The visitor's own file. If a computer on the shelf can open it, it opens here and never leaves this machine.
// If none can, it may be given to the agent: then, and only then, it goes to the Sprite.
import { knows, fine, hex } from './knows.js'
import { short } from './fat.js'

const $ = s => document.querySelector(s)
const safe = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const el = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls || '', innerHTML: html || '' })
const MOST = 1_400_000 // what fits on a floppy disk

// shelf: the computers that are here; open: shows a file on the stage; live: there is an agent behind this page; left: hears the number of a file that was given to it
export function yours({ shelf, open, live, left }) {
  const zone = $('#drop'),
    pick = $('#pick'),
    answer = $('#answer')
  const say = (...nodes) => {
    answer.replaceChildren(...nodes.map(n => (typeof n === 'string' ? el('p', '', n) : n)))
    answer.hidden = false
  }

  async function take(f) {
    if (!f) return
    if (f.size > MOST)
      return say(
        `<b>${safe(f.name)}</b> has ${Math.round(f.size / 1024).toLocaleString('en-US')} KB. Everything here has to fit on a floppy disk.`,
      )
    if (!f.size) return say(`<b>${safe(f.name)}</b> is empty. There is nothing left in it to open.`)
    const bytes = new Uint8Array(await f.arrayBuffer()),
      name = short(f.name).filter(Boolean).join('.'),
      known = knows(f.name, bytes)
    const computer = known?.id && shelf.find(s => s.id === known.id)
    if (computer) {
      say(`${known.says} That computer is still here. Your file stays on your machine.`)
      return open(onShelf(computer, { name, bytes, saved: f.lastModified, says: known.says }))
    }
    const well = !known && fine(bytes)
    if (well) return say(`<b>${safe(f.name)}</b> is ${well}. Nothing is wrong with it, your own computer can open it.`)
    const first = `${known ? known.says + ' ' : ''}Its first bytes are <code>${hex(bytes)}</code>. No computer on this shelf opens it yet.`
    if (known?.not) return say(`<b>${safe(f.name)}</b>: ${known.says}`)
    if (!live) return say(first)
    const give = el('button', 'main dark', 'Give it to the agent')
    give.onclick = async () => {
      give.disabled = true
      give.textContent = 'On its way'
      const where = `api/leave?name=${encodeURIComponent(f.name)}&saved=${f.lastModified}`
      const r = await fetch(where, { method: 'POST', body: bytes })
        .then(r => r.json())
        .catch(() => ({ error: 'The connection broke. Your file is still with you.' }))
      if (r.error) return say(first, safe(r.error))
      answer.hidden = true
      left(r.id)
      location.hash = 'night=' + r.id
    }
    say(
      first,
      'The agent can try. For that the file goes to its Sprite, and pictures of the old screen go to the model that reads them, nowhere else. Its notebook keeps what it learned about this kind of file, never what the file says. You get a link that only you know, and after a week everything is deleted.',
      give,
    )
  }

  pick.onchange = () => {
    take(pick.files[0])
    pick.value = ''
  }
  zone.onclick = () => pick.click()
  zone.onkeydown = e => ['Enter', ' '].includes(e.key) && (e.preventDefault(), pick.click())
  for (const t of ['dragenter', 'dragover']) addEventListener(t, e => (e.preventDefault(), zone.classList.add('over')))
  addEventListener('dragleave', e => e.relatedTarget || zone.classList.remove('over'))
  addEventListener('drop', e => {
    e.preventDefault()
    zone.classList.remove('over')
    $('#yours').scrollIntoView()
    take(e.dataTransfer.files[0])
  })
}

// the computer for a file that is not on the shelf has a colour of its own
export const OWN = { id: 'own', colour: '#5a2384', front: 'front1995' }

// everything that belongs to the story of the file on the shelf is taken off; what stays is the computer
const BARE = {
  mine: true,
  film: false,
  when: null,
  path: null,
  says: null,
  proof: null,
  sealed: null,
  night: null,
  others: null,
  wrong: null,
  story: null,
  why: null,
  may: null,
  fetched: null,
  touch: null,
  tap: null,
  play: true,
}

function onShelf(computer, { name, bytes, saved, says }) {
  const put = s => s?.replaceAll('{NAME}', name.toLowerCase()).replaceAll('{BASE}', name.split('.')[0].toLowerCase())
  return {
    ...computer,
    ...BARE,
    name,
    bytes,
    saved,
    lead: `${safe(name)}. ${safe(says)}`,
    done: computer.own.done,
    steps: computer.own.steps.map(s => ({ ...s, type: put(s.type) })),
  }
}

// a file the agent has opened, on the computer it built for it
export function fromNight(id, s) {
  const steps = s.kept.recipe.map(x => ({ ...x, type: x.type?.replaceAll('\\n', '\n'), wait: (x.wait || 1) * 1.2 }))
  steps.at(-1).open = true
  const place = `api/file/${id}`,
    name = short(s.name).filter(Boolean).join('.')
  return {
    ...OWN,
    ...BARE,
    name,
    saved: s.saved,
    by: s.kept.name,
    path: `${place}/file`,
    disk: `${place}/disk.img.gz`,
    night: place,
    steps,
    closed: 'Switching it on.',
    lead: `${safe(s.name)}, on the computer that ${safe(s.kept.name)} needs.`,
    done: `${safe(s.kept.name)} opened it. The keyboard is yours now.`,
  }
}

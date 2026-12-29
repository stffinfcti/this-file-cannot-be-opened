// The visitor's own file. If a computer on the shelf can open it, it opens here and never leaves this machine.
// If none can, it may stay for the night: then, and only then, it goes to the agent on the Sprite.
import { knows, hex } from './knows.js'
import { short } from './fat.js'

const $ = s => document.querySelector(s)
const safe = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const el = (tag, cls, html) => Object.assign(document.createElement(tag), { className: cls || '', innerHTML: html || '' })
const MOST = 1_400_000

export function yours({ shelf, open, live }) {
  const zone = $('#drop'), pick = $('#pick'), answer = $('#answer')
  const say = (...nodes) => { answer.replaceChildren(...nodes); answer.hidden = false }
  const take = async f => {
    if (!f) return
    if (f.size > MOST) return say(el('p', '', `<b>${safe(f.name)}</b> has ${Math.round(f.size / 1024).toLocaleString('en-US')} KB. Everything here has to fit on a floppy disk.`))
    const bytes = new Uint8Array(await f.arrayBuffer()), name = short(f.name).filter(Boolean).join('.'), k = knows(f.name, bytes), computer = k?.id && shelf.find(s => s.id === k.id)
    if (computer) { say(el('p', '', `${safe(k.says)} That computer is still here. Your file stays on your machine.`)); return open({ ...computer, mine: true, name, bytes, saved: f.lastModified, when: undefined, path: null, proof: null, sealed: null, night: null, others: null, wrong: null, play: true, done: computer.own.done, lead: `${safe(name)}. ${safe(k.says)}`, says: null, steps: computer.own.steps.map(s => ({ ...s, type: s.type?.replaceAll('{NAME}', name.toLowerCase()).replaceAll('{BASE}', name.split('.')[0].toLowerCase()) })) }) }
    const p = el('p', '', `${k ? safe(k.says) + ' ' : ''}Its first bytes are <code>${hex(bytes)}</code>. No computer on this shelf opens it yet.`)
    if (!live) return say(p)
    const go = Object.assign(el('button', 'main dark', 'Leave it here for the night'), {
      onclick: async () => {
        go.disabled = true; go.textContent = 'On its way'
        const r = await fetch(`api/leave?name=${encodeURIComponent(f.name)}&saved=${f.lastModified}`, { method: 'POST', body: bytes }).then(r => r.json()).catch(() => ({ error: 'The connection broke. Your file is still with you.' }))
        if (r.error) return say(p, el('p', '', safe(r.error)))
        location.hash = 'night=' + r.id
      },
    })
    say(p, el('p', '', 'The agent can work on it tonight. For that the file goes to its Sprite, and pictures of the old screen go to the model that reads them, nowhere else. You get a link that only you know. After a week everything is deleted.'), go)
  }
  pick.onchange = () => { take(pick.files[0]); pick.value = '' }
  zone.onclick = e => { if (e.target.closest('a, button.main')) return; pick.click() }
  for (const t of ['dragenter', 'dragover']) addEventListener(t, e => { e.preventDefault(); zone.classList.add('over') })
  addEventListener('dragleave', e => { if (!e.relatedTarget) zone.classList.remove('over') })
  addEventListener('drop', e => { e.preventDefault(); zone.classList.remove('over'); $('#yours').scrollIntoView(); take(e.dataTransfer.files[0]) })

  // coming back for a file that stayed the night
  let been = false
  async function back() {
    const id = /^#night=([\w-]{16})$/.exec(location.hash)?.[1]; if (!id) return
    const s = await fetch('api/file/' + id).then(r => r.json()).catch(() => null), go = () => $('#yours').scrollIntoView({ behavior: 'instant' }); if (!been) { been = true; go(); const still = setTimeout(go, 900); addEventListener('wheel', () => clearTimeout(still), { once: true }); addEventListener('touchmove', () => clearTimeout(still), { once: true }) }      // the pictures above arrive a little later and push everything down
    if (!s || s.error) return say(el('p', '', safe(s?.error || 'The Sprite does not answer.')))
    const n = s.night, tries = n?.attempts?.length || 0
    if (s.state === 'waiting') return say(el('p', '', `<b>${safe(s.name)}</b> is on the bench. ${s.before ? `${s.before} ${s.before === 1 ? 'file is' : 'files are'} before it.` : 'It is next.'} The agent starts at three o’clock at night, New York time. Keep this link and come back in the morning.`), copy())
    if (s.state === 'working') { say(el('p', '', `The agent is working on <b>${safe(s.name)}</b> right now. ${tries ? `${tries} ${tries === 1 ? 'computer has' : 'computers have'} failed so far.` : 'It is still reading.'}`), copy()); return setTimeout(back, 6000) }
    if (n?.kept) {
      const steps = n.kept.recipe.map(x => ({ ...x, type: x.type?.replaceAll('\\n', '\n'), wait: (x.wait || 1) * 1.2 })), like = shelf[0]; steps[steps.length - 1].open = true
      const go = Object.assign(el('button', 'main dark', 'Switch it on'), { onclick: () => open({ ...like, mine: true, name: short(s.name).filter(Boolean).join('.'), path: `api/file/${id}/file`, disk: `api/file/${id}/disk.img.gz`, by: n.kept.name, saved: s.saved, steps, says: null, proof: null, sealed: null, night: `api/file/${id}`, others: null, story: null, why: null, fetched: null, own: null, tap: null, play: true, lead: `${safe(s.name)} is open again.`, done: `${safe(n.kept.name)} opened it. The keyboard is yours now.` }) })
      return say(el('p', '', `<b>${safe(s.name)}</b> is open. ${safe(n.kept.proof)}`), Object.assign(new Image(), { src: `api/file/${id}/opened.png`, className: 'mineshot' }), go)
    }
    say(el('p', '', `<b>${safe(s.name)}</b> is still closed. ${tries ? `${tries} computers tried. ` : ''}${safe(n?.done?.gave_up || '')}`))
  }
  const copy = () => Object.assign(el('button', 'link', 'Copy the link'), { onclick: e => { navigator.clipboard?.writeText(location.href); e.target.textContent = 'Copied' } })
  addEventListener('hashchange', back); back()
}

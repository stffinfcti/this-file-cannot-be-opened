// Everything under the stage: the night of the file on it, the shelf, a place for the visitor's own file, and how it works.
const $ = (s, el = document) => el.querySelector(s)
const el = (tag, cls, html) => {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (html !== undefined) n.innerHTML = html
  return n
}
const safe = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c])
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
const count = n => WORDS[n] || String(n)
const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

const fronts = {},
  front = name =>
    (fronts[name] ??= fetch(`pic/${name}.json`)
      .then(r => r.json())
      .catch(() => null))

// one monitor from the front, with the last thing that computer showed
async function monitor(src, alt, name = 'front1995') {
  const m = el('div', 'monitor'),
    g = await front(name)
  const img = Object.assign(el('img', 'shot'), { src, alt, loading: 'lazy' }),
    box = Object.assign(el('img', 'case'), { src: `pic/${name}.webp`, alt: '', loading: 'lazy' })
  if (g) {
    // the picture is a hair larger than the hole in front of it
    const p = g.grid.flat(),
      x = p.map(a => a[0]),
      y = p.map(a => a[1]),
      x0 = Math.min(...x) - 0.008,
      x1 = Math.max(...x) + 0.008,
      y0 = Math.min(...y) - 0.008,
      y1 = Math.max(...y) + 0.008,
      seen = 1 - (g.top || 0) // the picture is empty above some monitors
    m.style.aspectRatio = 1 / seen
    Object.assign(img.style, {
      left: x0 * 100 + '%',
      top: ((y0 - 1 + seen) / seen) * 100 + '%',
      width: (x1 - x0) * 100 + '%',
      height: ((y1 - y0) / seen) * 100 + '%',
    })
  }
  m.append(img, box)
  return m
}

export async function night(file, tryIt) {
  const s = $('#night')
  s.replaceChildren()
  if (!file.night) return
  const log = await (await fetch(file.night + '/log.json')).json(),
    tries = log.attempts.filter(t => t.phase !== 'recipe'),
    good = tries.filter(t => t.result === 'opened').length,
    label = t => t.name || t.programs.map(p => p.as).join(' and ') || 'DOS alone'
  s.append(
    el(
      'h2',
      '',
      `${count(tries.length)} computers were built for this file. ${good === tries.length ? 'All of them' : good ? count(good) : 'None of them'} could open it.`,
    ),
  )
  s.append(
    el(
      'p',
      'lead',
      file.story ||
        'The agent works alone. It reads the first bytes, fetches old programs from the archives that still give them away, builds a PC around them and looks at the screen. This is the last thing each computer showed.',
    ),
  )
  const row = el('div', 'tries')
  s.append(row)
  for (const t of tries) {
    const card = el('article', t.result === 'opened' ? 'try good' : 'try'),
      w = file.others?.[t.n]
    card.append(
      await monitor(`${file.night}/try-${t.n}.png`, 'Its screen', file.front),
      el('h3', '', safe(label(t))),
      el('p', '', safe(t.result === 'opened' ? file.why || t.why : t.why)),
    )
    if (t.result === 'opened' && t.n === log.kept?.n && log.kept.permission)
      card.append(
        el(
          'p',
          'may',
          `It may stay here. Its makers say in ${safe(log.kept.permission.file.split('/').pop())}: “${safe(log.kept.permission.words)}”`,
        ),
      )
    if (t.n === log.kept?.n && (file.may || file.fetched)) card.append(el('p', 'may', safe(file.may || file.fetched)))
    if (w) card.append(Object.assign(el('button', 'link', 'Switch it on'), { onclick: () => tryIt(w) }))
    row.append(card)
  }
  if (log.remembered?.length)
    s.append(
      el(
        'div',
        'knew',
        `<h3>What it knew before it began</h3><p>From its notebook, written after earlier nights:</p><ul>${log.remembered
          .slice(0, 4)
          .map(n => `<li>${safe(n.text)}</li>`)
          .join('')}</ul>`,
      ),
    )
  if (log.done?.learned)
    s.append(
      el(
        'figure',
        'learned',
        `<blockquote>${safe(log.done.learned)}</blockquote><figcaption>From the agent’s notebook, for the next file</figcaption>`,
      ),
    )
  const all = el('details', 'steps', `<summary>Read the whole night, step by step</summary>`),
    list = el('ol')
  for (const x of log.steps)
    if (x.did)
      list.append(
        el(
          'li',
          '',
          `<time>${clock(x.at)}</time><div>${x.thought ? `<p>${safe(x.thought)}</p>` : ''}<code>${safe(x.did)} ${safe(
            Object.values(x.with || {})
              .filter(v => typeof v !== 'object' && v !== '')
              .join(' · ')
              .replaceAll('\n', ' ⏎ ')
              .slice(0, 220),
          )}</code></div>`,
        ),
      )
  all.append(list)
  s.append(all)
}

export function shelf(files, now, open) {
  const s = $('#shelf')
  s.replaceChildren(el('h2', '', files.length === 1 ? 'One file that is open again.' : `${count(files.length)} files that are open again.`))
  const row = el('div', 'cards')
  s.append(row)
  for (const f of files) {
    const c = Object.assign(el('button', 'card' + (f === now ? ' now' : '')), { onclick: () => open(f) })
    c.style.backgroundColor = f.colour
    c.style.setProperty('--on', f.ink || '#fff')
    c.style.backgroundImage = `url(pic/${f.id}-wide-disk.jpg)`
    c.append(el('b', '', safe(f.name)), el('span', '', safe(f.card)))
    row.append(c)
  }
}

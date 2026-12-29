// A whole night with a Box folder: the old file is taken out of it, and what became of it is laid beside it. Box is a small
// stand-in here that knows the five calls the agent makes, and refuses everything else.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { recorded, serve } from '../tools/model.mjs'

const ROOT = new URL('../', import.meta.url).pathname

function standIn(files) {
  const items = [
    { id: '1', type: 'folder', name: 'Old files', parent: '0' },
    ...files.map((f, i) => ({
      id: `f${i}`,
      type: 'file',
      parent: '1',
      content_modified_at: '1982-05-07T12:00:00Z',
      size: f.data.length,
      ...f,
    })),
  ]
  const state = { closed: true } // the first evening Box takes nothing
  const body = async req => Buffer.concat(await Array.fromAsync(req))
  const answer = async (req, res) => {
    const url = new URL(req.url, 'http://box'),
      json = (code, x) => res.writeHead(code, { 'content-type': 'application/json' }).end(JSON.stringify(x)),
      p = url.pathname
    if (req.method === 'GET' && p === '/2.0/users/me') return json(200, { id: 'me' })
    const list = /^\/2\.0\/folders\/(\w+)\/items$/.exec(p)
    if (req.method === 'GET' && list) {
      const inside = items.filter(x => x.parent === list[1])
      return json(200, { total_count: inside.length, entries: inside.slice(+url.searchParams.get('offset')).map(({ data, ...x }) => x) })
    }
    if (req.method === 'POST' && p === '/2.0/folders') {
      const { name, parent } = JSON.parse(await body(req)),
        x = { id: 'd' + items.length, type: 'folder', name, parent: parent.id }
      items.push(x)
      return json(201, { id: x.id })
    }
    const file = /^\/2\.0\/files\/(\w+)\/content$/.exec(p)
    if (req.method === 'GET' && file) return res.end(items.find(x => x.id === file[1]).data)
    if (req.method === 'POST' && p === '/upload/files/content') {
      const form = await new Response(await body(req), { headers: { 'content-type': req.headers['content-type'] } }).formData()
      if (typeof form.get('attributes') !== 'string') return json(400, { message: 'API upload contained multiple file parts' }) // the real Box is just as strict
      if (state.closed) return json(503, { message: 'not now' })
      const { name, parent } = JSON.parse(form.get('attributes'))
      const x = { id: 'u' + items.length, type: 'file', name, parent: parent.id, data: Buffer.from(await form.get('file').arrayBuffer()) }
      items.push(x)
      return json(201, { entries: [{ id: x.id }] })
    }
    json(403, { refused: `${req.method} ${p}` })
  }
  return serve(answer).then(s => ({ ...s, items, state }))
}

test('an old file in the Box folder: worked on once, and the result lies beside it', { timeout: 280000 }, async t => {
  const inbox = fs.mkdtempSync(path.join(os.tmpdir(), 'inbox-')),
    old = fs.readFileSync(ROOT + 'web/files/DONKEY.BAS')
  const box = await standIn([
    { name: 'DONKEY.BAS', data: old },
    { name: 'How this works.txt', data: Buffer.from('...') },
  ])
  const model = await recorded(ROOT + 'web/nights/donkey/log.json')
  t.after(() => (model.stop(), box.stop(), fs.rmSync(inbox, { recursive: true })))
  const shift = async () => {
    const env = {
      ...process.env,
      INBOX: inbox,
      MODEL_URL: model.url,
      BOX_URL: box.url,
      NOTEBOOK_URL: '',
      CONTROLS: '3',
      BUDGET: '3',
      HOME_URL: 'https://example.org',
    }
    const p = spawn(process.execPath, ['agent/shift.mjs'], { cwd: ROOT, env })
    let words = ''
    for (const s of [p.stdout, p.stderr]) s.on('data', d => (words += d))
    await new Promise(r => p.on('exit', r))
    return words
  }
  assert.match(await shift(), /open: GW-BASIC 2026[\s\S]*Box did not take it/)
  box.state.closed = false
  const words = await shift(),
    place = box.items.find(x => x.name === 'DONKEY.BAS, open')
  assert.ok(place, words)
  assert.doesNotMatch(words, /on the bench/, 'the night is over, only the way back to Box was missing')
  const inside = Object.fromEntries(box.items.filter(x => x.parent === place.id).map(x => [x.name, x.data]))
  assert.deepEqual(Object.keys(inside).sort(), ['The computer.html', 'The notes.txt', 'The screen.png'])
  assert.match(inside['The notes.txt'].toString(), /Opened by: GW-BASIC 2026[\s\S]*#night=[\w-]{16}/)
  assert.equal(inside['The screen.png'].subarray(1, 4).toString(), 'PNG')
  assert.ok(inside['The computer.html'].length > 1e6)
  assert.deepEqual(box.items.find(x => x.id === 'f0').data, old, 'the old file is untouched')
  const before = box.items.length
  assert.match(await shift(), /0 files/, 'the next night has nothing left to do')
  assert.equal(box.items.length, before)
})

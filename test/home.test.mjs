// The house around the page: what it hands out, what it takes in, and what it keeps to itself.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { allowed } from '../agent/shops.mjs'

const ROOT = new URL('../', import.meta.url).pathname
const inbox = fs.mkdtempSync(path.join(os.tmpdir(), 'inbox-'))
const house = spawn(process.execPath, ['server/home.mjs'], { cwd: ROOT, env: { ...process.env, PORT: '0', INBOX: inbox, ASLEEP: '1' } })
const port = await new Promise(r => house.stdout.once('data', d => r(/\d+/.exec(d)[0])))
const at = (p, o) => fetch(`http://127.0.0.1:${port}${p}`, o)
test.after(() => (house.kill(), fs.rmSync(inbox, { recursive: true })))

test('hands out the page, and nothing beside it', async () => {
  assert.match(await (await at('/')).text(), /This file cannot be opened/)
  for (const p of ['/%2e%2e/agent/mind.mjs', '/..%2fagent%2fmind.mjs', '/js', '/nothing']) assert.equal((await at(p)).status, 404, p)
  assert.equal((await at('/', { method: 'DELETE' })).status, 405)
})

test('sends a part of a film when only a part is wanted', async () => {
  const r = await at('/film/doom-wide.mp4', { headers: { range: 'bytes=4-7' } })
  assert.equal(r.status, 206)
  assert.equal(await r.text(), 'ftyp')
})

test('takes a file, keeps its date, and gives it back only under its number', async () => {
  const saved = Date.parse('1991-08-06T12:00:00Z')
  const { id } = await (
    await at(`/api/leave?name=${encodeURIComponent('../../LETTER 1.WP')}&saved=${saved}`, { method: 'POST', body: 'WPC, dear all' })
  ).json()
  assert.match(id, /^[\w-]{16}$/)
  const s = await (await at('/api/file/' + id)).json()
  assert.deepEqual([s.name, s.size, s.saved, s.state, s.before], ['LETTER 1.WP', 13, saved, 'waiting', 0])
  assert.equal(await (await at(`/api/file/${id}/file`)).text(), 'WPC, dear all')
  for (const p of ['file.json', '..%2ffile.json', 'log.json', 'words.txt']) assert.equal((await at(`/api/file/${id}/${p}`)).status, 404, p)
  assert.equal((await at('/api/file/' + 'A'.repeat(16))).status, 404)
})

test('says no to too much', async () => {
  assert.equal((await at('/api/leave?name=EMPTY', { method: 'POST' })).status, 400)
  assert.equal((await at('/api/leave?name=BIG', { method: 'POST', body: new Uint8Array(1_500_000) })).status, 413)
  assert.equal((await at('/api/leave?name=SECOND', { method: 'POST', body: 'x' })).status, 200)
  assert.equal((await at('/api/leave?name=THIRD', { method: 'POST', body: 'x' })).status, 429)
})

test('the agent may only go to the places on its list', () => {
  assert.ok(allowed('https://www.nic.funet.fi/pub/msdos/graphics/00Index'))
  for (const u of [
    'http://www.nic.funet.fi/pub/msdos/',
    'https://www.nic.funet.fi/pub/',
    'https://www.nic.funet.fi/pub/msdos/../../etc/passwd',
    'https://a@www.nic.funet.fi/pub/msdos/',
    'https://example.org/',
    'file:///etc/passwd',
    'not an address',
  ])
    assert.ok(!allowed(u), u)
})

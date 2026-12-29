// The night of DONKEY.BAS once more, from the first byte to the notebook, with the model played back from its log.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn } from 'node:child_process'
import { recorded } from '../tools/model.mjs'

const ROOT = new URL('../', import.meta.url).pathname

test('a whole night: found, proven, played again from zero, compared, allowed', { timeout: 280000 }, async t => {
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'night-')),
    model = await recorded(ROOT + 'web/nights/donkey/log.json')
  const p = spawn(process.execPath, ['agent/night.mjs', 'web/files/DONKEY.BAS'], {
    cwd: ROOT,
    env: { ...process.env, OUT: out, MODEL_URL: model.url, NOTEBOOK_URL: '' },
  })
  t.after(() => (model.stop(), p.kill(), fs.rmSync(out, { recursive: true })))
  let words = ''
  for (const s of [p.stdout, p.stderr]) s.on('data', d => (words += d))
  const code = await new Promise(r => p.on('exit', r))
  assert.equal(code, 0, words)
  const log = JSON.parse(fs.readFileSync(path.join(out, 'log.json')))
  assert.equal(log.done.opened, true, words)
  assert.ok(log.kept.replay.same > 98.8, 'the replay shows the same picture, as far as a moving game can')
  assert.ok(log.kept.permission.words.startsWith('Permission is hereby granted'))
  assert.deepEqual(
    log.attempts.map(t => t.result),
    ['opened', 'opened', 'failed', 'failed'],
  )
  for (const f of ['opened.png', 'try-1.png', 'try-4.png', 'disk.img.gz']) assert.ok(fs.statSync(path.join(out, f)).size > 500, f)
})

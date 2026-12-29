// What the page says about a file before anybody sends it anywhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { knows, fine } from '../web/js/knows.js'

const old = name => fs.readFileSync(new URL('../files/' + name, import.meta.url))
const bytes = (...parts) => {
  const b = new Uint8Array(600)
  let i = 0
  for (const p of parts.flatMap(p => (typeof p === 'string' ? [...p].map(c => c.charCodeAt(0)) : [p]))) b[i++] = p
  return b
}

test('knows the files that a computer on the shelf can open', () => {
  assert.equal(knows('E1M1-010.LMP', old('E1M1-010.LMP')).id, 'doom')
  assert.equal(knows('DONKEY.BAS', old('DONKEY.BAS')).id, 'donkey')
  assert.equal(knows('letter.doc', bytes(0x31, 0xbe, 0, 0)).id, 'word')
  assert.equal(knows('LMP.TXT', bytes('nothing special')), null)
})

test('does not promise a game that is not free', () => {
  assert.ok(knows('map15.lmp', bytes(109, 3, 1, 15)).not)
  assert.ok(knows('e2m3.lmp', bytes(109, 3, 2, 3)).not)
  assert.equal(knows('e1m3.lmp', bytes(106, 3, 1, 3)).not, undefined)
})

test('sends nobody away with a file that opens everywhere', () => {
  assert.equal(fine(bytes('%PDF-1.4')), 'a PDF')
  assert.equal(fine(new TextEncoder().encode('Dear Mom,\r\n\r\nit rains.')), 'plain text')
  assert.equal(fine(bytes(0xd0, 0xcf, 0x11, 0xe0)), 'a document from Office 97 or later')
  assert.equal(fine(old('DONKEY.BAS')), null)
})

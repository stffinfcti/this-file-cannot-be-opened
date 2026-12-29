// The notes of a finished night, for a notebook that is new or was lost.
//   node tools/lessons.mjs LOG.json FILE [LOG.json FILE ...] [write]        shows them; "write" puts them into the notebook
import fs from 'node:fs'
import path from 'node:path'
import { lessons, write } from '../agent/notebook.mjs'
import { kind } from '../agent/words.mjs'

const list = process.argv.slice(2),
  put = list.at(-1) === 'write' && list.pop(),
  notes = []
for (let i = 0; i < list.length; i += 2) {
  const name = path.basename(list[i + 1])
  notes.push(
    ...lessons(
      name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      kind({ name, bytes: fs.readFileSync(list[i + 1]) }),
      JSON.parse(fs.readFileSync(list[i])),
    ),
  )
}
if (put) await write(notes)
console.log(put ? `${notes.length} notes written` : JSON.stringify(notes, null, 1))

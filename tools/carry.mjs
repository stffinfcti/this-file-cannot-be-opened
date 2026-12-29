// The computer in one file, made without a browser:   node tools/carry.mjs donkey OUT.html
import fs from 'node:fs'
import zlib from 'node:zlib'
import { carry } from '../web/js/carry.js'

const WEB = new URL('../web/', import.meta.url).pathname,
  [, , id, out] = process.argv
const part = async path => new Uint8Array(fs.readFileSync(WEB + path))
const f = JSON.parse(fs.readFileSync(WEB + 'files/shelf.json')).find(f => f.id === id)
const html = await carry({ ...f, bytes: await part(f.path), disk: new Uint8Array(zlib.gunzipSync(await part(f.disk))) }, part)
fs.writeFileSync(out, html)
console.log(out, (html.length / 1e6).toFixed(2), 'MB')

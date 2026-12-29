// The house around the page, on the Sprite: hands out the page, takes in files nobody could open, and says how their night went.
//   PORT=8080 node server/home.mjs
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { Readable } from 'node:stream'

const ROOT = new URL('../', import.meta.url).pathname, WEB = path.join(ROOT, 'web'), INBOX = path.join(ROOT, 'inbox')
const LIMIT = { bytes: 1_400_000, perVisitor: 2, waiting: 12 }
const WORD = 'https://download.microsoft.com/download/word97win/Wd55_be/97/WIN98/EN-US/Wd55_ben.exe'
const TYPES = { html: 'text/html; charset=utf-8', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8', json: 'application/json', wasm: 'application/wasm', jpg: 'image/jpeg', png: 'image/png', mp4: 'video/mp4', mp3: 'audio/mpeg', woff2: 'font/woff2', txt: 'text/plain; charset=utf-8' }
fs.mkdirSync(INBOX, { recursive: true })

const json = (res, code, body) => { res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }); res.end(JSON.stringify(body)) }
const wait = [], day = () => new Date().toISOString().slice(0, 10), visitors = new Map()
const who = req => crypto.createHash('sha256').update(day() + (req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress || '')).digest('hex').slice(0, 16)      // only a daily fingerprint is kept, never the address
const waiting = () => fs.readdirSync(INBOX).filter(d => fs.existsSync(path.join(INBOX, d, 'file.json')) && !fs.existsSync(path.join(INBOX, d, 'done')))

function page(req, res, url) {
  let file = path.normalize(path.join(WEB, decodeURIComponent(url.pathname))); if (!file.startsWith(WEB)) return json(res, 404, { error: 'no' })
  if (file.endsWith('/')) file += 'index.html'
  let st; try { st = fs.statSync(file); if (st.isDirectory()) throw 0 } catch { res.writeHead(404, { 'content-type': 'text/plain' }); return res.end('This page cannot be opened either.') }
  const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`, head = { 'content-type': TYPES[file.split('.').pop()] || 'application/octet-stream', etag: tag, 'cache-control': /\.(html|js|css|json)$/.test(file) ? 'no-cache' : 'public, max-age=86400', 'accept-ranges': 'bytes' }
  if (req.headers['if-none-match'] === tag) { res.writeHead(304, head); return res.end() }
  const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  if (r) {
    const from = r[1] ? +r[1] : Math.max(0, st.size - +r[2]), to = r[1] && r[2] ? Math.min(+r[2], st.size - 1) : st.size - 1
    if (from > to || from >= st.size) { res.writeHead(416, { 'content-range': `bytes */${st.size}` }); return res.end() }
    res.writeHead(206, { ...head, 'content-range': `bytes ${from}-${to}/${st.size}`, 'content-length': to - from + 1 }); return req.method === 'HEAD' ? res.end() : fs.createReadStream(file, { start: from, end: to }).pipe(res)
  }
  res.writeHead(200, { ...head, 'content-length': st.size }); req.method === 'HEAD' ? res.end() : fs.createReadStream(file).pipe(res)
}

// Word 5.5 is Microsoft's. Nothing of it lies here: the visitor's browser gets it from Microsoft, this only opens the door between the two.
async function word(res) {
  const r = await fetch(WORD, { headers: { 'user-agent': 'old-file-agent/1.0' } }); if (!r.ok) return json(res, 502, { error: 'Microsoft answered ' + r.status })
  res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-length': r.headers.get('content-length') || undefined, 'cache-control': 'private, max-age=86400' }); Readable.fromWeb(r.body).pipe(res)
}

// Leave a file for the night. It gets a door number only the visitor knows.
async function leave(req, res, url) {
  const me = who(req), n = visitors.get(me) || 0; if (n >= LIMIT.perVisitor) return json(res, 429, { error: `Only ${LIMIT.perVisitor} files a day from one visitor, sorry.` })
  if (waiting().length >= LIMIT.waiting) return json(res, 429, { error: 'The shelf for tonight is full. Try again tomorrow.' })
  const parts = []; let size = 0; for await (const c of req) { size += c.length; if (size > LIMIT.bytes) return json(res, 413, { error: 'That does not fit on a floppy disk.' }); parts.push(c) }
  if (!size) return json(res, 400, { error: 'The file is empty.' })
  const id = crypto.randomBytes(12).toString('base64url'), dir = path.join(INBOX, id), name = path.basename(url.searchParams.get('name') || 'FILE').replace(/[^\w.\- ]/g, '_').slice(0, 60) || 'FILE'
  fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, name), Buffer.concat(parts)); const saved = new Date(+url.searchParams.get('saved') || Date.now()); fs.utimesSync(path.join(dir, name), saved, saved)
  fs.writeFileSync(path.join(dir, 'file.json'), JSON.stringify({ name, size, left: new Date().toISOString() })); visitors.set(me, n + 1); json(res, 200, { id, before: waiting().length - 1 })
}
function status(res, id, rest) {
  const dir = path.join(INBOX, id); if (!/^[\w-]{16}$/.test(id) || !fs.existsSync(path.join(dir, 'file.json'))) return json(res, 404, { error: 'Nobody left a file under this number.' })
  if (rest === 'file') { res.writeHead(200, { 'content-type': 'application/octet-stream', 'content-disposition': 'attachment', 'cache-control': 'private, no-store' }); return fs.createReadStream(path.join(dir, JSON.parse(fs.readFileSync(path.join(dir, 'file.json'))).name)).pipe(res) }
  if (rest) { const f = path.join(dir, 'night', path.basename(rest)); if (!/^(try-\d+|opened)\.png$|^disk\.img\.gz$|^log\.json$/.test(path.basename(rest)) || !fs.existsSync(f)) return json(res, 404, { error: 'no' }); res.writeHead(200, { 'content-type': TYPES[rest.split('.').pop()] || 'application/octet-stream', 'cache-control': 'private, max-age=3600' }); return fs.createReadStream(f).pipe(res) }
  const file = JSON.parse(fs.readFileSync(path.join(dir, 'file.json'))), log = path.join(dir, 'night', 'log.json'), done = fs.existsSync(path.join(dir, 'done')); let night = null; try { night = JSON.parse(fs.readFileSync(log)) } catch {}
  json(res, 200, { name: file.name, size: file.size, left: file.left, saved: fs.statSync(path.join(dir, file.name)).mtimeMs, state: done ? 'done' : night ? 'working' : 'waiting', before: done ? 0 : waiting().indexOf(id), night })
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'), p = url.pathname
  try {
    if (p === '/api/word' && req.method === 'GET') return await word(res)
    if (p === '/api/leave' && req.method === 'POST') return await leave(req, res, url)
    if (p.startsWith('/api/file/') && req.method === 'GET') { const [id, ...r] = p.slice(10).split('/'); return status(res, id, r.join('/')) }
    if (p.startsWith('/api/')) return json(res, 404, { error: 'no such door' })
    if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'no' })
    page(req, res, url)
  } catch (e) { console.error(new Date().toISOString(), p, e.message); if (!res.headersSent) json(res, 500, { error: 'Something broke here. The file is fine.' }); else res.destroy() }
}).listen(+process.env.PORT || 8080, () => console.log('open on', +process.env.PORT || 8080))

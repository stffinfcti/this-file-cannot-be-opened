// The house around the page, on the Sprite: hands out the page, takes in the files nobody could open, wakes the agent for them,
// and shows how it is getting on.
//   PORT=8080 node server/home.mjs
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { spawn } from 'node:child_process'
import { Readable } from 'node:stream'
import { ROOT, INBOX, MOST, at, has, read, waiting, lay, spent, busy } from '../agent/inbox.mjs'

const WEB = path.join(ROOT, 'web'),
  DAY_MONEY = +(process.env.DAY_MONEY || 2.5)
const LIMIT = { perVisitor: 2, waiting: 12 }
const WORD = 'https://download.microsoft.com/download/word97win/Wd55_be/97/WIN98/EN-US/Wd55_ben.exe'
const TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  json: 'application/json',
  wasm: 'application/wasm',
  jpg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
  woff2: 'font/woff2',
}
const type = file => TYPES[file.split('.').pop()] || 'application/octet-stream'

function json(res, code, body) {
  res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' })
  res.end(JSON.stringify(body))
}

function page(req, res, url) {
  let file = path.normalize(path.join(WEB, decodeURIComponent(url.pathname)))
  if (file.endsWith('/')) file += 'index.html'
  const st = file.startsWith(WEB) && fs.statSync(file, { throwIfNoEntry: false })
  if (!st || !st.isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    return res.end('This page cannot be opened either.')
  }
  const tag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`
  const head = {
    'content-type': type(file),
    etag: tag,
    'accept-ranges': 'bytes',
    'cache-control': /\.(html|js|css|json)$/.test(file) ? 'no-cache' : 'public, max-age=600',
  }
  if (req.headers['if-none-match'] === tag) return res.writeHead(304, head).end()
  const send = (code, more, part) => {
    res.writeHead(code, { ...head, ...more })
    req.method === 'HEAD' ? res.end() : fs.createReadStream(file, part).pipe(res)
  }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  if (!range) return send(200, { 'content-length': st.size })
  const start = range[1] ? +range[1] : Math.max(0, st.size - +range[2]),
    end = range[1] && range[2] ? Math.min(+range[2], st.size - 1) : st.size - 1
  if (start > end || start >= st.size) return res.writeHead(416, { 'content-range': `bytes */${st.size}` }).end()
  send(206, { 'content-range': `bytes ${start}-${end}/${st.size}`, 'content-length': end - start + 1 }, { start, end })
}

// Word 5.5 is Microsoft's. Nothing of it lies here: the visitor's browser gets it from Microsoft, this only opens the door between the two.
async function word(res) {
  const r = await fetch(WORD, { headers: { 'user-agent': 'old-file-agent/1.0' } })
  if (!r.ok) return json(res, 502, { error: 'Microsoft answered ' + r.status })
  const size = r.headers.get('content-length')
  res.writeHead(200, { 'content-type': type('exe'), 'cache-control': 'private, max-age=86400', ...(size && { 'content-length': size }) })
  Readable.fromWeb(r.body).pipe(res)
}

// Only a daily fingerprint of a visitor is kept, in memory, never the address.
const visitors = new Map()
const who = req => {
  const address = req.headers['fly-client-ip'] || req.headers['x-forwarded-for'] || req.socket.remoteAddress
  return crypto
    .createHash('sha256')
    .update(new Date().toDateString() + address)
    .digest('hex')
    .slice(0, 16)
}

// A file is left. It gets a number that only its owner knows, and the agent starts at once when it can.
async function leave(req, res, url) {
  const me = who(req),
    before = visitors.get(me) || 0
  if (before >= LIMIT.perVisitor) return json(res, 429, { error: `Only ${LIMIT.perVisitor} files a day from one visitor, sorry.` })
  if (waiting().length >= LIMIT.waiting)
    return json(res, 429, { error: 'So many files are waiting that there is no room for another one. Try again tomorrow.' })
  const parts = []
  let size = 0
  for await (const c of req) if ((size += c.length) <= MOST) parts.push(c) // read to the end even when it is too much, or the visitor never hears why
  if (size > MOST) return json(res, 413, { error: 'That does not fit on a floppy disk.' })
  if (!size) return json(res, 400, { error: 'The file is empty.' })
  visitors.set(me, before + 1)
  const id = lay(url.searchParams.get('name') || 'FILE', Buffer.concat(parts), +url.searchParams.get('saved') || Date.now())
  wake()
  json(res, 200, { id })
}

function wake() {
  if (process.env.ASLEEP || spent() >= DAY_MONEY) return
  const words = fs.openSync(path.join(INBOX, 'shift.txt'), 'a')
  spawn(process.execPath, [path.join(ROOT, 'agent/shift.mjs'), 'day'], {
    cwd: ROOT,
    detached: true,
    stdio: ['ignore', words, words],
  }).unref()
}

// /api/file/ID            how far it is
// /api/file/ID/THING      the file itself, a picture, the log, or the disk
function status(res, id, thing) {
  if (!/^[\w-]{16}$/.test(id) || !has(id, 'file.json')) return json(res, 404, { error: 'Nobody left a file under this number.' })
  const file = read(id)
  if (thing) {
    const now = thing === 'now.png',
      f = thing === 'file' ? at(id, file.name) : at(id, 'night', path.basename(thing))
    if (thing !== 'file' && !/^((try-\d+|opened|now)\.png|disk\.img\.gz|log\.json)$/.test(thing)) return json(res, 404, { error: 'no' })
    if (!fs.existsSync(f)) return json(res, 404, { error: 'not yet' })
    res.writeHead(200, {
      'content-type': thing === 'file' ? type('') : type(f),
      'cache-control': now ? 'no-store' : 'private, max-age=3600',
      'x-content-type-options': 'nosniff',
      ...(thing === 'file' && { 'content-disposition': 'attachment' }),
    })
    return fs.createReadStream(f).pipe(res)
  }
  const done = has(id, 'done'),
    log = read(id, 'night/log.json'),
    queue = waiting()
  json(res, 200, {
    name: file.name,
    size: file.size,
    saved: fs.statSync(at(id, file.name)).mtimeMs,
    state: done ? 'done' : log && !log.broke && busy() ? 'working' : 'waiting',
    before: done ? 0 : queue.indexOf(id),
    soon: busy(),
    now: log?.now || null,
    thought: log?.thought || '',
    steps: log?.steps.length || 0,
    tries: (log?.attempts || []).map(t => ({ n: t.n, name: t.name, result: t.result, why: t.why })),
    kept: log?.kept || null,
    gave_up: log?.done?.gave_up || null,
  })
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x'),
      p = url.pathname
    try {
      if (p === '/api/word' && req.method === 'GET') return await word(res)
      if (p === '/api/leave' && req.method === 'POST') return await leave(req, res, url)
      if (p.startsWith('/api/file/') && req.method === 'GET') {
        const [id, ...rest] = p.slice('/api/file/'.length).split('/')
        return status(res, id, rest.join('/'))
      }
      if (p.startsWith('/api/')) return json(res, 404, { error: 'no such door' })
      if (!['GET', 'HEAD'].includes(req.method)) return json(res, 405, { error: 'no' })
      page(req, res, url)
    } catch (e) {
      console.error(new Date().toISOString(), p, e.message)
      res.headersSent ? res.destroy() : json(res, 500, { error: 'Something broke here. The file is fine.' })
    }
  })
  .listen(+process.env.PORT || 8080, function () {
    console.log('open on', this.address().port)
  })

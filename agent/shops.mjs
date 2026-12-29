// The places that still hand out old programs with their makers' permission. The agent may look nowhere else.
export const SHOPS = [
  [
    'https://ftp.fu-berlin.de/pc/games/idgames/',
    'Doom archive, mirrored by the Free University of Berlin: the free (shareware) versions of Doom in historic/ and idstuff/doom/, recordings in lmps/',
  ],
  [
    'https://files.scene.org/browse/mirrors/hornet/music/programs/',
    'Hornet archive at scene.org: music programs of the 1990s (trackers in trackers/, players in players/)',
  ],
  [
    'https://download.microsoft.com/download/word97win/Wd55_be/97/WIN98/EN-US/Wd55_ben.exe',
    'Microsoft itself: Word 5.5 for DOS (1991), given away free since 1999, one package',
  ],
  [
    'https://codeberg.org/tkchia/GW-BASIC/releases/download/20261005/GWB26A05.ZIP',
    "GW-BASIC, Microsoft's BASIC of 1983, open source since 2020, built from that source",
  ],
  [
    'https://codeberg.org/tkchia/GW-BASIC/raw/branch/master/',
    'the texts that belong to that GW-BASIC: README.md and LICENSE (single files only)',
  ],
  [
    'https://raw.githubusercontent.com/microsoft/MS-DOS/main/',
    "Microsoft's own MS-DOS repository: programs and samples of DOS 1.25 and 2.0 in v1.25/bin/ and v2.0/bin/ (single files only, no folder listing; LICENSE is in the main folder)",
  ],
  [
    'https://www.nic.funet.fi/pub/msdos/',
    'Finnish University Network, open since 1990: free programs and shareware for DOS in folders by subject, 00Index in every folder says what is what',
  ],
  ['https://www.ibiblio.org/pub/micro/pc-stuff/freedos/files/', 'FreeDOS files at ibiblio: the free DOS and its tools'],
]
export const allowed = u => {
  try {
    const x = new URL(u)
    return (
      (x.protocol === 'https:' && !x.username && !u.includes('..') && SHOPS.some(([s]) => u.startsWith(s))) ||
      u.startsWith('https://files.scene.org/get/mirrors/hornet/music/programs/')
    )
  } catch {
    return false
  }
}
const UA = { 'User-Agent': 'old-file-agent/1.0' }
export async function browse(url) {
  if (!allowed(url)) throw Error('that address is not on the list of places')
  const r = await fetch(url, { headers: UA, redirect: 'follow', signal: AbortSignal.timeout(25000) })
  if (!r.ok) throw Error('the place answered ' + r.status)
  const kind = r.headers.get('content-type') || '',
    b = Buffer.from(await r.arrayBuffer())
  if (!/html/.test(kind)) {
    const t = b.toString('latin1')
    return /[\0-\x06]/.test(t.slice(0, 2000)) ? `not a text (${b.length} bytes), use get` : t.slice(0, 6000)
  }
  const seen = new Set(),
    out = []
  for (const [, h, t] of b.toString('utf8').matchAll(/<a\s[^>]*href=["']([^"'#?]+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let u
    try {
      u = new URL(h, r.url).href
    } catch {
      continue
    }
    u = u.replace('files.scene.org/view/', 'files.scene.org/browse/')
    if (/files\.scene\.org\/browse\/.*\.\w{2,4}$/.test(u)) u = u.replace('/browse/', '/get/')
    if (!allowed(u) || u === url || url.startsWith(u) || seen.has(u)) continue
    seen.add(u)
    out.push(u.startsWith(url) ? decodeURIComponent(u.slice(url.length)) : u)
  }
  return out.length ? out.slice(0, 260).join('\n') : 'nothing listed here'
}
export async function get(url) {
  if (!allowed(url)) throw Error('that address is not on the list of places')
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(60000) })
  if (!r.ok) throw Error('the place answered ' + r.status)
  const b = Buffer.from(await r.arrayBuffer())
  if (b.length > 12e6) throw Error('too big for a disk of that time')
  if (/^\s*<(!doctype|html)/i.test(b.subarray(0, 60).toString('latin1'))) throw Error('that is a web page, not a package')
  return b
}

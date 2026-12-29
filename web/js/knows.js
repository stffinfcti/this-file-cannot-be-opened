// Which of the computers on the shelf can open this file? Asked are only its bytes, here in the browser.
const at = (b, i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0))
const DOOM = { 104: '1.4', 105: '1.5', 106: '1.666', 107: '1.7', 108: '1.8', 109: '1.9' }

export function knows(name, b) {
  const ext = name.split('.').pop().toLowerCase(),
    start = String.fromCharCode(...b.slice(0, 40))
  const song =
    at(b, 0x2c, 'SCRM') ||
    at(b, 0, 'IMPM') ||
    at(b, 0, 'Extended Module:') ||
    ['M.K.', 'M!K!', '6CHN', '8CHN', 'FLT4'].some(s => at(b, 1080, s))
  if (song) return { id: 'song', says: 'This is a song from a tracker: samples and notes, not a recording.' }
  if (b[0] === 0x31 && b[1] === 0xbe && b[2] === 0 && b[3] === 0) {
    if (b[96] || b[97]) return { says: 'This is a document from Write, the little word processor of Windows 3.' }
    return { id: 'word', says: 'The first two bytes, 31 BE, say Microsoft Word for DOS.' }
  }
  if (ext === 'bas' && (b[0] === 0xff || /^\s*\d+\s/.test(start)))
    return { id: 'donkey', says: 'This is a program in BASIC, with line numbers.' }
  if (ext === 'lmp' && DOOM[b[0]] && b.length > 40) {
    // the first episode is free since 1993, the rest of Doom is not
    if (b[3] > 9)
      return {
        says: `This is a recording from Doom II, level ${b[3]}. Doom II is still for sale, so the agent may not fetch it.`,
        not: true,
      }
    if (b[2] > 1)
      return {
        says: `This is a recording from Doom, episode ${b[2]}. Only the first episode is free, so the agent may not fetch it.`,
        not: true,
      }
    if (b[0] === 109) return { id: 'doom', says: 'A recording from Doom 1.9, first episode.' }
    return { says: `This is a recording from Doom ${DOOM[b[0]]}, first episode.` }
  }
  return null
}

// Files that every computer still opens. For these nobody has to build one.
const FINE = [
  [0, '\xff\xd8\xff', 'a JPEG picture'],
  [0, '\x89PNG', 'a PNG picture'],
  [0, 'GIF8', 'a GIF picture'],
  [8, 'WEBP', 'a WebP picture'],
  [0, '%PDF', 'a PDF'],
  [0, 'ID3', 'an MP3 song'],
  [4, 'ftyp', 'a film or a photo from a phone'],
  [0, 'PK\x03\x04', 'a ZIP package, or a document of today, which is the same thing inside'],
  [8, 'WAVE', 'a sound'],
  [0, 'II*\0', 'a TIFF picture'],
  [0, 'MM\0*', 'a TIFF picture'],
  [0, '\xd0\xcf\x11\xe0', 'a document from Office 97 or later'],
]
export function fine(b) {
  const known = FINE.find(([i, s]) => at(b, i, s))
  if (known) return known[2]
  return b.length > 0 && b.slice(0, 4096).every(x => x === 9 || x === 10 || x === 13 || (x > 31 && x < 127)) ? 'plain text' : null
}

// The first bytes, as the agent sees them
export const hex = (b, n = 16) => [...b.slice(0, n)].map(x => x.toString(16).padStart(2, '0')).join(' ')

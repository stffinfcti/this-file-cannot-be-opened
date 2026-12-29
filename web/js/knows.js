// Which of the computers on the shelf can open this file? Asked are only its bytes, here in the browser.
const at = (b, i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0))
const DOOM = { 104: '1.4', 105: '1.5', 106: '1.666', 107: '1.7', 108: '1.8', 109: '1.9' }

export function knows(name, b) {
  const ext = name.split('.').pop().toLowerCase()
  if (at(b, 0x2c, 'SCRM') || at(b, 0, 'IMPM') || at(b, 0, 'Extended Module:') || ['M.K.', 'M!K!', '6CHN', '8CHN', 'FLT4'].some(s => at(b, 1080, s))) return { id: 'song', says: 'This is a song from a tracker: samples and notes, not a recording.' }
  if (b[0] === 0x31 && b[1] === 0xbe && b[2] === 0 && b[3] === 0) return { id: 'word', says: 'The first two bytes, 31 BE, say Microsoft Word for DOS.' }
  if ((b[0] === 0xff && ext === 'bas') || (ext === 'bas' && /^\s*\d+\s/.test(String.fromCharCode(...b.slice(0, 40))))) return { id: 'donkey', says: 'This is a program in BASIC, with line numbers.' }
  if (ext === 'lmp' && DOOM[b[0]] && b.length > 40) return b[0] === 109 && b[2] === 1 ? { id: 'doom', says: 'A recording from Doom 1.9, first episode.' } : { id: null, says: `This is a recording from Doom ${DOOM[b[0]]}, ${b[2] === 1 ? 'first' : 'episode ' + b[2]}.` }
  return null
}

// The first bytes, as the agent sees them
export const hex = (b, n = 16) => [...b.slice(0, n)].map(x => x.toString(16).padStart(2, '0')).join(' ')

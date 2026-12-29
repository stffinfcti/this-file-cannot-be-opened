// Takes the lock off a song of Second Reality (Future Crew, 1993).
//   node tools/unlock.mjs LOCKED.S3M OUT.S3M
// The two songs in the public source of the demo open in every player, show their title and play noise: before they gave
// the files away, the makers had mixed every byte of the notes with its own place in the pattern. Only their demo knew.
// Found by looking at 77 patterns side by side: where nothing is played, the lock itself becomes visible.
import fs from 'node:fs'

const [, , from, to] = process.argv,
  b = fs.readFileSync(from)
const orders = b.readUInt16LE(32),
  instruments = b.readUInt16LE(34),
  patterns = b.readUInt16LE(36),
  list = 96 + orders + instruments * 2
for (let i = 0; i < patterns; i++) {
  const at = b.readUInt16LE(list + i * 2) * 16
  if (at) for (let j = 2, n = b.readUInt16LE(at); j < n; j++) b[at + j] ^= (j ^ (j << 2)) & 255
}
fs.writeFileSync(to, b)

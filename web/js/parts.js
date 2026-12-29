// Where the parts of a computer come from. Everything is fetched once and kept.
import { dos, PARTS } from './dos.js'
import { unzip } from './unzip.js'

export const here = new URL('../', import.meta.url).href
const cache = new Map()

// ".gz" files are unpacked on the way in
export function load(path) {
  if (!cache.has(path))
    cache.set(
      path,
      fetch(new URL(path, here))
        .then(async r => {
          if (!r.ok) throw Error(`${path}: ${r.status}`)
          return new Uint8Array(
            await (path.endsWith('.gz') ? new Response(r.body.pipeThrough(new DecompressionStream('gzip'))) : r).arrayBuffer(),
          )
        })
        .catch(e => {
          cache.delete(path)
          throw e
        }),
    )
  return cache.get(path)
}

// Some things may be used by everybody but not handed out by us. They come from their makers' own package, which is opened here.
const packs = new Map()
function pack(url) {
  if (!packs.has(url))
    packs.set(
      url,
      load(url)
        .then(unzip)
        .catch(e => {
          packs.delete(url)
          throw e
        }),
    )
  return packs.get(url)
}

// an old file: a path, or {in: package, name: file}
export async function old(path) {
  if (typeof path === 'string') return load(path)
  return (await pack(path.in)).find(f => f.path.split('/').pop() === path.name).data
}

// A disk is either one the agent kept, or a list of what belongs on it. Then it is put together here, in the browser,
// from such a package.
const made = new Map()
export function hard(disk) {
  if (typeof disk === 'string') return load(disk)
  if (!made.has(disk))
    made.set(
      disk,
      (async () => {
        const [files, ...parts] = await Promise.all([pack(disk.from), ...PARTS.map(n => load('lib/dos/' + n))])
        return dos(Object.fromEntries(PARTS.map((n, i) => [n, parts[i]])), {
          ...disk,
          files: files.map(f => ({ ...f, path: disk.as + '/' + f.path })),
        })
      })().catch(e => {
        made.delete(disk)
        throw e
      }),
    )
  return made.get(disk)
}

// everything one computer needs
export async function partsFor(disk) {
  const [bios, vga, kept] = await Promise.all([load('lib/seabios.bin'), load('lib/vgabios.bin'), hard(disk)])
  return { bios, vga, disk: kept, wasm: here + 'lib/v86.wasm' }
}

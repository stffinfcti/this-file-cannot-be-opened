// The owner's Box: one folder called "Old files". Whatever lies in it in the evening is on the bench at night,
// and in the morning a folder with the open file lies beside it. Reached through Fly's connector, so no key is on this computer.
const GATE = process.env.BOX_URL ?? 'http://sprite.internal/v1/gateway/box/KAA0OzuYz6pJoIosPlofFQ'
export const FOLDER = 'Old files',
  HELP = 'How this works.txt'

async function call(path, options = {}, patience = 60000) {
  const r = await fetch(GATE + path, { ...options, signal: AbortSignal.timeout(patience) })
  if (!r.ok) throw Object.assign(Error(`Box answered ${r.status}`), { status: r.status, said: await r.json().catch(() => ({})) })
  return r
}
const json = async (path, options) => (await call(path, options)).json()

export async function list(folder) {
  const all = []
  for (let offset = 0; ;) {
    const r = await json(`/2.0/folders/${folder}/items?limit=500&offset=${offset}&fields=id,type,name,size,content_modified_at`)
    all.push(...r.entries)
    offset += r.entries.length
    if (!r.entries.length || offset >= r.total_count) return all
  }
}

// the folder of this name, made when it is not there yet
export async function folder(name, parent = '0') {
  const there = (await list(parent)).find(x => x.type === 'folder' && x.name === name)
  if (there) return there.id
  return (
    await json('/2.0/folders?fields=id', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, parent: { id: parent } }),
    })
  ).id
}

export const take = async id => Buffer.from(await (await call(`/2.0/files/${id}/content`)).arrayBuffer())

// lays a file into a folder; when one of that name is there already, this becomes its new version
export async function lay(parent, name, data) {
  const send = path => {
    const form = new FormData()
    form.append('attributes', JSON.stringify({ name, parent: { id: parent } })) // as plain text: Box takes a part with a file name for the file
    form.append('file', new Blob([data]), name)
    return json(path, { method: 'POST', body: form })
  }
  try {
    return (await send('/upload/files/content')).entries[0].id
  } catch (e) {
    const old = e.status === 409 && e.said.context_info?.conflicts?.id
    if (!old) throw e
    return (await send(`/upload/files/${old}/content`)).entries[0].id
  }
}

export const there = () =>
  GATE
    ? call('/2.0/users/me?fields=id', {}, 9000).then(
        () => true,
        () => false,
      )
    : Promise.resolve(false)

// The notebook that outlives every night: one Pinecone index, reached through Fly's connector, so its key is not on this computer.
// After a night the agent writes down what it learned. Before the next one it looks up what sounds like the new file.
// Without the connector everything works the same, only without memory.
const GATE = process.env.NOTEBOOK_URL ?? 'http://sprite.internal/v1/gateway/pinecone/LNhvTg_2JllDQRaJZ6vKLw', INDEX = 'old-files', PAGE = `/indexes/${INDEX}/namespaces/bench/documents`

async function call(path, body, patience = 20000) {
  for (let pause = 400; ; pause *= 3) {
    let r, text = ''
    try {
      r = await fetch(GATE + path, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Pinecone-Api-Version': '2026-10' }, body: JSON.stringify(body), signal: AbortSignal.timeout(patience) })
      text = await r.text()
      if (r.ok) return text.trim() ? JSON.parse(text) : {}
      if (r.status === 404 && /amespace/.test(text)) return {}          // nothing has been written on this page yet
    } catch (e) { text = e.message }
    if (pause > 4000 || (r && ![429, 500, 502, 503, 504].includes(r.status))) throw Error(`notebook: ${r?.status || ''} ${text.slice(0, 200)}`)
    await new Promise(r => setTimeout(r, pause))
  }
}

// once, when there is no index yet: Pinecone turns the sentences into meaning by itself
export const begin = () => call('/indexes', { name: INDEX, deployment: { deployment_type: 'managed', cloud: 'aws', region: 'us-east-1' }, schema: { fields: { text: { type: 'string', description: 'One thing the agent learned about an old file, in one plain sentence.', full_text_search: { language: 'en', stemming: true, stop_words: true }, embed: { model: 'llama-text-embed-v2' } } } } })

// things: [{_id, text, ...}]
export const write = async things => (GATE && things.length ? call(PAGE + '/upsert', { documents: things }) : null)

// by meaning and by words at once; near: how close the meaning is, from -1 to 1
export async function remember(about, most = 5) {
  if (!GATE) return []
  const r = await call(PAGE + '/search', { score_by: [{ type: 'embed', fields: ['text'], query: about }, { type: 'text', fields: ['text'], query: about }], fusion: { type: 'rrf', include_scores: true }, top_k: most, include_fields: ['*'] }, 9000)
  return (r.matches || []).map(m => ({ id: m._id, text: m.text, file: m.file, near: +((m._clauses || [])[0]?.score || 0).toFixed(3) }))
}

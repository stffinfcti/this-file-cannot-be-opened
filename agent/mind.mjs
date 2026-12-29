// The model that thinks and sees. On the Sprite it is reached through one of Fly's connectors, so no key is on this computer.
const GATE = process.env.MODEL_URL || 'http://sprite.internal/v1/gateway/custom_api/jSjKByND-BmiqWEWo-6cHw'
const MODEL = process.env.MODEL_NAME || 'accounts/fireworks/models/kimi-k3p1-pro'
const PATIENCE = +(process.env.MODEL_TRIES || 5)

export const image = png => ({ type: 'image_url', image_url: { url: 'data:image/png;base64,' + png.toString('base64') } })

// tools: what it may do; must: the name of the one tool it has to answer with; room: how long an answer may be
export async function ask(messages, { tools, must, room = 700 } = {}) {
  const body = { model: MODEL, messages, max_tokens: room, temperature: 0.4, reasoning_effort: 'none' }
  if (tools) Object.assign(body, { tools, tool_choice: must ? { type: 'function', function: { name: must } } : 'auto' })
  let said
  for (let i = 0; i < PATIENCE; i++) {
    if (i) await new Promise(r => setTimeout(r, 750 * 2 ** i))
    try {
      const r = await fetch(GATE + '/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(90000),
      })
      said = await r.json().catch(() => ({ status: r.status }))
    } catch (e) {
      said = { error: e.message }
    }
    const m = said.choices?.[0]?.message
    if (!m) continue
    const use = said.usage || {},
      calls = m.tool_calls || []
    return {
      message: { role: 'assistant', content: m.content || '', ...(calls.length && { tool_calls: calls }) },
      text: (m.content || '').trim(),
      calls,
      cost: use.cost || 0,
      tokens: [use.prompt_tokens || 0, use.prompt_tokens_details?.cached_tokens || 0, use.completion_tokens || 0],
    }
  }
  throw Error('the model does not answer: ' + JSON.stringify(said).slice(0, 300))
}

// The model that thinks and sees. On the Sprite it is reached through a Fly connector, so no key is on this computer.
const URL_ = process.env.MODEL_URL || 'http://sprite.internal/v1/gateway/custom_api/jSjKByND-BmiqWEWo-6cHw', MODEL = process.env.MODEL_NAME || 'accounts/fireworks/models/kimi-k3p1-pro'
// must: the name of the one tool it has to answer with
export async function ask(messages, tools, room = 700, must) {
  for (let i = 0; ; i++) {
    let r, j; try { r = await fetch(URL_ + '/chat/completions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model: MODEL, messages, max_tokens: room, temperature: .4, reasoning_effort: 'none', ...(tools && { tools, tool_choice: must ? { type: 'function', function: { name: must } } : 'auto' }) }), signal: AbortSignal.timeout(90000) }); j = await r.json().catch(() => ({})) } catch (e) { j = { error: e.message } }
    const m = j.choices?.[0]?.message; if (m) return { message: { role: 'assistant', content: m.content || '', ...(m.tool_calls?.length && { tool_calls: m.tool_calls }) }, text: (m.content || '').trim(), calls: m.tool_calls || [], cost: j.usage?.cost || 0, tokens: [j.usage?.prompt_tokens || 0, j.usage?.prompt_tokens_details?.cached_tokens || 0, j.usage?.completion_tokens || 0] }
    if (i >= 4) throw Error('the model does not answer: ' + JSON.stringify(j).slice(0, 300)); await new Promise(r => setTimeout(r, 1500 * 2 ** i))
  }
}

// A model made of a kept night: it answers every question with what the real one did back then, step by step.
// With it a whole night can be tested without a model, a key or a cent. The computers and the packages are real.
import http from 'node:http'
import fs from 'node:fs'

export function recorded(logFile) {
  const log = JSON.parse(fs.readFileSync(logFile)),
    steps = log.steps.filter(s => s.did),
    seen = log.kept.witness
  let at = 0
  const answer = body => {
    if (body.tool_choice?.function?.name === 'compare') return { calls: [['compare', { facts: seen.facts, summary: seen.summary }]] }
    if (!body.tools) return { content: seen.sees }
    const s = steps[at++]
    return s ? { content: s.thought, calls: [[s.did, s.with]] } : { calls: [['good_night', { learned: 'The log was over.' }]] }
  }
  return serve(async (req, res) => {
    let text = ''
    for await (const c of req) text += c
    const { content = '', calls = [] } = answer(JSON.parse(text))
    const message = {
      role: 'assistant',
      content,
      tool_calls: calls.map(([name, a], i) => ({
        id: `call-${at}-${i}`,
        type: 'function',
        function: { name, arguments: JSON.stringify(a) },
      })),
    }
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ choices: [{ message }], usage: { cost: 0.001, prompt_tokens: 100, completion_tokens: 10 } }))
  })
}

export const serve = handler =>
  new Promise(done => {
    const s = http
      .createServer(handler)
      .listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}`, stop: () => (s.closeAllConnections(), s.close()) }))
  })

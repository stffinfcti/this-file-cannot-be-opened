// Somebody who only sees the picture, not the hopes.
// In its first night this agent believed a wrong computer, and a witness who was asked for one word believed it too. So now one
// model writes down what stands on a screen without knowing what it is for, and a second look compares that, fact by fact,
// with the sealed note that came with the file. Without a note it is compared with the claim, and the file has to speak for itself.
import { ask, image } from './mind.mjs'

const LOOK =
  'This is the screen of an old computer. Write down what it shows: every number, name and headline that can be read, and what is drawn there, if it is a picture. Do not guess and do not interpret.'

const against = {
  note: (note, seen) =>
    `A note was sealed when the old file was made. This is what it says:\n${note}\n\nSomebody else looked at the screen of a computer that is said to show the content of that file, and wrote down:\n${seen}\n\nTake every fact in the note that a screen could show (numbers, times, names, titles). For each one say whether the screen says the same, says something else, or does not show it.`,
  claim: (claim, seen) =>
    `Somebody claims that these things stand on the screen of an old computer:\n${claim}\n\nSomebody else, who only saw the screen, wrote down:\n${seen}\n\nTake every line of the claim. For each one say whether what was written down says the same, says something else, or does not show it. Two people call the same colour or the same shape by different names, that is not something else.`,
}

const COMPARE = {
  type: 'function',
  function: {
    name: 'compare',
    description: 'the comparison, fact by fact',
    parameters: {
      type: 'object',
      properties: {
        facts: {
          type: 'array',
          items: {
            type: 'object',
            properties: { fact: { type: 'string' }, verdict: { type: 'string', enum: ['same', 'different', 'not shown'] } },
            required: ['fact', 'verdict'],
          },
        },
        summary: { type: 'string', description: 'one short sentence' },
      },
      required: ['facts', 'summary'],
    },
  },
}

// claim: what the agent says can be read there; picture: a PNG; letters: the text of a text screen;
// bytes: the old file; programs: the contents of everything that came with the program
export async function witness({ claim, note, picture, letters, bytes, programs }) {
  const look = await ask([{ role: 'user', content: [{ type: 'text', text: LOOK }, image(picture)] }], { room: 500 })
  const task = note ? against.note(note, look.text) : against.claim(claim, look.text)
  const answer = await ask([{ role: 'user', content: task }], { tools: [COMPARE], must: 'compare', room: 900 })
  let compared = { facts: [], summary: 'no answer' }
  try {
    compared = JSON.parse(answer.calls[0].function.arguments)
  } catch {}
  const count = verdict => compared.facts.filter(f => f.verdict === verdict).length
  const same = count('same'),
    different = count('different'),
    hidden = count('not shown')

  // words on the screen that stand in the bytes of the file, and not in the program that shows them
  const inFile = bytes.toString('latin1').toLowerCase(),
    inProgram = programs.map(b => Buffer.from(b).toString('latin1').toLowerCase()).join('\0')
  const words = new Set(`${letters} ${look.text}`.toLowerCase().match(/[a-z0-9]{4,}/g))
  const own = note ? [] : [...words].filter(w => inFile.includes(w) && !inProgram.includes(w))

  // A picture has no words that could be found in its file. Then the claim may be right, but the file has not spoken yet
  const fits = !different && (note ? same >= 3 : same >= 2 && same >= hidden)
  return {
    agree: fits,
    wordless: !note && own.length < 2,
    sees: look.text,
    facts: compared.facts,
    summary: compared.summary,
    own: own.slice(0, 40),
    same,
    different,
    hidden,
    cost: look.cost + answer.cost,
  }
}

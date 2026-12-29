// What the agent can do. Every tool says in plain words what it is for: the model decides, the bench does it.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { png, grow } from '../pc/pc.mjs'
import { QUIET, enter } from './bench.mjs'
import { browse } from './shops.mjs'
import { witness } from './witness.mjs'
import { clean } from './words.mjs'

const plain = t =>
  String(t)
    .replace(/[^\x20-\x7e]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// night: { file, note, out, log, bench, limits, phase, kept, done, others, say }
export function tools(night) {
  const { file, note, out, log, bench, limits, say } = night
  const left = () => limits.tries - bench.built

  // after the file is open, a few other computers have to show that it was not luck
  const another = () => ({
    text:
      ++night.others >= limits.others
        ? 'Noted. That is enough proof. Settle the permission if you have not, then say good_night.'
        : `Noted. ${limits.others - night.others} more, a different kind of computer than the ones before.`,
  })

  return {
    browse: {
      does: 'Look into a folder, or read a text file, at one of the places.',
      takes: { url: 'string' },
      run: async a => ({ text: await browse(a.url) }),
    },

    get: {
      does: 'Fetch a package from one of the places onto the bench. It is unpacked by itself. "as" is a short name for it, one word.',
      takes: { url: 'string', as: 'string' },
      async run(a) {
        const { as, files } = await bench.fetch(a.url, a.as)
        return {
          text: `On the bench as ${as}: ${files.length} files. ${files
            .slice(0, 60)
            .map(f => f.path + ' ' + f.data.length)
            .join(', ')}`,
        }
      },
    },

    read: {
      does: 'Read a text on the bench, such as a manual or a readme. "file" is NAME/FILE as listed by get. "find": a word to look for, or empty for the beginning.',
      takes: { file: 'string', find: 'string?' },
      async run(a) {
        const f = bench.find(a.file).file
        if (!f) throw Error('no such file on the bench')
        const text = clean(Buffer.from(f.data).toString('latin1').replace(/\r/g, ''))
        if (!a.find) return { text: text.slice(0, 5000) }
        const word = new RegExp(
          String(a.find)
            .toLowerCase()
            .replace(/[^a-z0-9 ]/g, '.'),
          'g',
        )
        const places = [...text.toLowerCase().matchAll(word)].slice(0, 5).map(m => text.slice(Math.max(0, m.index - 250), m.index + 550))
        return { text: places.join('\n[...]\n') || 'that word is not in it' }
      },
    },

    build: {
      does: 'Build a new computer: DOS on a hard disk, your programs in C:\\NAME, the old file on the floppy in drive A:. Ends the attempt before, if one is open. "name": what would stand on its label, only program and version, at most 24 letters, such as "Doom 1.8". "idea" is one short sentence: what you think will open the file and why.',
      takes: { name: 'string', idea: 'string', programs: 'array', expanded_memory: 'boolean?', mouse: 'boolean?' },
      async run(a) {
        await bench.close('failed', 'given up for the next idea', false)
        if (left() <= 0) return { text: `No attempts left tonight. Use ${night.kept ? 'good_night' : 'give_up'}.` }
        if (night.phase === 'recipe') return { text: 'First the recipe.' }
        return bench.build({
          name: String(a.name || '').slice(0, 60),
          idea: a.idea,
          programs: a.programs || [],
          ems: !!a.expanded_memory,
          mouse: !!a.mouse,
          phase: night.phase,
        })
      },
    },

    type: {
      does: 'Type on the keyboard. \\n is Enter; a line without it at its end stands there and is not sent. Then see the screen after "wait" seconds (1 to 60).',
      takes: { text: 'string', wait: 'number' },
      run: a => bench.step({ type: enter(a.text) }, a.wait),
    },

    press: {
      does: 'Press one key or a combination like enter, esc, f3, alt+f, ctrl+c, down, space, y. Then see the screen after "wait" seconds.',
      takes: { key: 'string', wait: 'number' },
      run: a => bench.step({ press: a.key }, a.wait),
    },

    wait: {
      does: 'Let the computer run and look again after "seconds" (1 to 60).',
      takes: { seconds: 'number' },
      run: a => bench.step({}, a.seconds),
    },

    picture: {
      does: 'See the screen as a picture instead of letters (colours, highlighted menu lines).',
      takes: {},
      run: async () => ({ text: 'The screen as a picture, attached.', image: grow(bench.running().pc.frame()) }),
    },

    watch: {
      does: 'For things that move or pass quickly: let the computer run and get nine pictures on one sheet, in reading order, taken evenly over "seconds" (3 to 45).',
      takes: { seconds: 'number' },
      run: a => bench.watch(a.seconds),
    },

    failed: {
      does: 'This computer cannot open the file. Say what happened on the screen in one short plain sentence, for the notebook. "picture": 1 to 9 if one of the nine pictures of the last sheet shows the failure best, 0 for the screen as it stands.',
      takes: { why: 'string', picture: 'integer?' },
      async run(a) {
        const now = bench.running(),
          p = now.frames?.[a.picture - 1]
        if (p) now.shown = png(p)
        await bench.close('failed', a.why)
        return night.phase === 'controls' ? another() : { text: `Noted and thrown away. ${left()} attempts left.` }
      },
    },

    opened: {
      does: 'The file is open and you can prove it with one screen. "facts": two to six short facts that can be read on exactly this screen (a title, a name, a number, a sentence), nothing that was on another screen and nothing about the program. "proof": one sentence for the notebook. "picture": 1 to 9 if the proof is on one of the nine pictures of the last sheet, 0 for the screen as it stands. "heard": true if the file is something to listen to; then the sound card must really be playing it at this moment.',
      takes: { facts: 'array', proof: 'string', picture: 'integer?', heard: 'boolean?' },
      async run(a) {
        const now = bench.running(),
          p = now.frames?.[a.picture - 1],
          frame = p || now.pc.frame()
        if (a.heard && now.pc.sound().now < QUIET)
          return { text: 'Not proven. The sound card has played nothing but silence in the last seconds.' }
        now.shown = png(frame)
        const seen = await witness({
          claim: (a.facts || []).join('\n') || a.proof,
          note,
          picture: grow(frame),
          letters: p || now.pc.scr.graphical ? '' : now.pc.text(),
          bytes: file.bytes,
          programs: now.programs.flatMap(p =>
            bench.packages
              .get(p.as)
              .files.map(f => f.data)
              .filter(d => Buffer.compare(Buffer.from(d), file.bytes)),
          ),
        })
        const { same, different, hidden, cost, ...found } = seen
        log.cost += cost
        say(
          `  witness: ${same} the same, ${different} different, ${hidden} not shown. ${seen.summary}${note ? '' : ` From the file itself: ${seen.own.slice(0, 12).join(', ') || 'nothing'}`}`,
        )
        if (!seen.agree) {
          log.steps.push({ at: night.clock(), witness: found })
          return {
            text: `Not proven. Somebody who only saw that screen wrote down: ${seen.sees}\nIt was held against ${note ? 'the sealed note' : 'your claim'}: ${same} facts agree, ${different} are different, ${hidden} cannot be seen there. Either the screen with the proof comes at another moment, or this computer shows the file wrongly.`,
          }
        }
        const near = night.phase === 'controls' ? 0 : await bench.restless()
        await bench.close('opened', a.proof)
        if (night.phase === 'controls') return another()
        const { n, name, idea, programs, setup, disk, shown } = now
        night.kept = { disk, frame, near, heard: !!a.heard, wordless: seen.wordless }
        log.found = { n, name, idea, programs, setup, proof: a.proof, heard: !!a.heard, witness: found }
        fs.writeFileSync(path.join(out, 'opened.png'), shown)
        night.phase = 'recipe'
        return {
          text: `It is open, and somebody who only saw the screen agrees${note ? ' and so does the sealed note' : ''}. Now write the recipe: the shortest list of steps that opens the file on a fresh copy of this same computer. It will be replayed from zero.${seen.wordless ? ` Nothing on that screen can be found in the bytes of the file, as with every picture. So the recipe is played a second time with an empty file of the same name, and then this screen must not come.` : ''}`,
        }
      },
    },

    recipe: {
      does: 'The shortest list of steps that opens the file on a fresh copy of the computer. Every step has one of: "type" (text, \\n is Enter), "press" (a key), and always "wait" (seconds to wait after it).',
      takes: { steps: 'steps' },
      async run(a) {
        if (night.phase !== 'recipe') return { text: 'The recipe comes after "opened".' }
        const steps = (a.steps || []).slice(0, 40),
          r = await bench.replay(night.kept, steps)
        if (r.after === null)
          return {
            text: `The replay never showed the proof picture again (closest ${r.alike.toFixed(0)} % the same). At the end the screen said: ${r.screen.slice(0, 600) || '(a picture)'}\nWrite a better recipe.`,
          }
        if (r.silent) return { text: 'The replay showed the same picture, but nothing was heard. Write a better recipe.' }
        const { wordless } = night.kept
        if (wordless) {
          const twin = await bench.replay(night.kept, steps, { empty: true, patience: 4 })
          if (twin.after !== null) {
            say('  the same picture came with an empty file, too')
            return {
              text: `The replay showed the picture again. But it came just the same when the file in drive A: was empty! So it does not come from that file, but from something that lies beside the program. Write a recipe that opens A:\\${file.short} itself.`,
            }
          }
          say('  with an empty file of the same name the picture does not come')
        }
        fs.writeFileSync(path.join(out, 'disk.img.gz'), zlib.gzipSync(night.kept.disk, { level: 9 }))
        log.kept = {
          ...log.found,
          recipe: steps,
          replay: { after: +r.after.toFixed(1), same: +r.alike.toFixed(2), ...(wordless && { empty: true }) },
        }
        delete log.found
        night.phase = 'controls'
        say(`  replayed from zero: the same picture after ${r.after.toFixed(1)} s`)
        return {
          text: `Replayed from zero, and after ${r.after.toFixed(0)} s the screen showed the same picture again. This computer is kept. Now make sure that it was not luck: build ${limits.others} other computers that a reasonable person would have tried for this file: the version right beside this one, a much older one, another program of its kind. Play the same recipe, watch what each really does with the file, and close each with "failed" or "opened" and one plain sentence about what happened on the screen. Then settle the permission and say good_night.`,
        }
      },
    },

    permission: {
      does: 'Before a computer may stay on the shelf: where do the makers of its program say that it may be passed on? "file" is NAME/FILE on the bench, "words" their exact words (one sentence, copied from there). If nothing in the package allows it, leave "words" empty; then the computer is kept only for the owner of this file.',
      takes: { file: 'string', words: 'string' },
      async run(a) {
        if (!log.kept) return { text: 'That comes after the recipe.' }
        const words = plain(a.words)
        if (!words) {
          log.kept.permission = null
          return { text: 'Noted. This computer is kept only for the owner of the file.' }
        }
        // the words must come from the package that is kept, or, for single files, from the same project
        const { as, name, pack, file: f } = bench.find(a.file),
          project = url => new URL(url).pathname.split('/').slice(0, 3).join('/')
        if (f && !log.kept.programs.some(p => p.as === as || (pack.files.length === 1 && project(p.url) === project(pack.url))))
          return {
            text: 'That is the package of another computer. The words have to come from the one that is kept, or from the place it came from.',
          }
        if (!f || words.length < 12 || !plain(Buffer.from(f.data).toString('latin1')).toLowerCase().includes(words.toLowerCase()))
          return { text: 'Those words do not stand in that file. Copy them exactly, or leave them empty.' }
        log.kept.permission = { file: `${as}/${name}`, words }
        return { text: 'Checked, the words stand there. This computer may stay on the shelf.' }
      },
    },

    good_night: {
      does: 'The file is open, the recipe is kept, the permission is settled and the other computers have been tried. "learned": one or two sentences for the notebook that will help with the next file: about this kind of file and the programs, nothing about what this file says.',
      takes: { learned: 'string' },
      async run(a) {
        if (!log.kept) return { text: 'Not yet.' }
        if (log.kept.permission === undefined) return { text: 'First settle the permission.' }
        if (night.others + (bench.now ? 1 : 0) < Math.min(2, limits.others) && left() > 0)
          return { text: 'One more computer first, a different one.' }
        await bench.close('failed', 'closed for the night', false)
        night.done = { opened: true, learned: a.learned }
        return { text: 'Good night.' }
      },
    },

    give_up: {
      does: 'Nothing on this bench can open it tonight. Say what is missing.',
      takes: { why: 'string' },
      async run(a) {
        await bench.close('failed', a.why)
        night.done = { gave_up: a.why }
        return { text: 'Noted.' }
      },
    },
  }
}

// the same table in the form the model reads; "?" marks what may be left out
const TYPES = {
  array: { type: 'array', items: { type: 'string' } },
  steps: {
    type: 'array',
    items: {
      type: 'object',
      properties: { type: { type: 'string' }, press: { type: 'string' }, wait: { type: 'number' } },
      required: ['wait'],
    },
  },
}
export const described = table =>
  Object.entries(table).map(([name, { does, takes }]) => {
    const args = Object.entries(takes).map(([k, t]) => [k, t.replace('?', ''), !t.endsWith('?')])
    return {
      type: 'function',
      function: {
        name,
        description: does,
        parameters: {
          type: 'object',
          properties: Object.fromEntries(args.map(([k, t]) => [k, TYPES[t] || { type: t }])),
          required: args.filter(x => x[2]).map(x => x[0]),
        },
      },
    }
  })

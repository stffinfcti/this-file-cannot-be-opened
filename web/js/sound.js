// The loudspeaker of the old computer. A browser only lets a page make sound after a click, so the
// click prepares it and the next computer that is switched on takes it.
const Real = window.AudioContext || window.webkitAudioContext, all = new Set()
let ready = null
export let loud = true

function make() {
  const c = new Real(), knob = c.createGain()
  knob.gain.value = loud ? 1 : 0; knob.connect(c.destination)
  Object.defineProperty(c, 'destination', { value: knob }); c.knob = knob          // whatever the computer plays goes through this knob
  all.add(c); c.addEventListener('statechange', () => c.state === 'closed' && all.delete(c))
  return c
}
const prepare = () => { if (Real && !ready) { ready = make(); ready.resume().catch(() => {}) } }
for (const t of ['click', 'keydown', 'touchend']) addEventListener(t, prepare, true)
if (Real) window.AudioContext = function () { const c = ready || make(); ready = null; return c }

export function volume(yes) { loud = yes; for (const c of all) c.knob.gain.setTargetAtTime(yes ? 1 : 0, c.currentTime, 0.02) }

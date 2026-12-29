// How far apart are two pictures of a screen? 0 is the same dot for dot, 1 is nothing in common.
export function unlike(a, b) {
  if (!a || !b || a.w !== b.w || a.h !== b.h) return 1
  let sum = 0,
    n = 0
  for (let i = 0; i < a.data.length; i += 4 * 7) {
    sum += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i + 1] - b.data[i + 1]) + Math.abs(a.data[i + 2] - b.data[i + 2])
    n += 3
  }
  return sum / n / 255
}
export const SAME = 0.0006 // only a blinking cursor or a flickering lamp may differ

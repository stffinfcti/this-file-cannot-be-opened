// The disk builder for the bench: the same one the page uses, with its parts read from this folder.
import fs from 'node:fs'
import { dos as build, PARTS } from '../web/js/dos.js'
const parts = Object.fromEntries(PARTS.map(n => [n, new Uint8Array(fs.readFileSync(new URL('./dos/' + n, import.meta.url)))]))
export const dos = options => build(parts, options)

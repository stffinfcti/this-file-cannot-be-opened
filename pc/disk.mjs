// The free DOS plus whatever belongs on it, as a hard disk that starts by itself.
import { harddisk } from '../web/js/fat.js'; import fs from 'node:fs'
const D = new URL('./dos/', import.meta.url).pathname, r = n => new Uint8Array(fs.readFileSync(D + n)), t = s => new Uint8Array(Buffer.from(s.replace(/\n/g, '\r\n'), 'latin1'))
// files: [{path, data, date}]; ems: expanded memory, as many programs of 1993 wanted it; auto: lines for the start file
export function dos({ files = [], ems = false, mouse = false, sound = true, auto = '', mb = 20 } = {}) {
  const cfg = ['LASTDRIVE=Z', 'FILES=40', 'BUFFERS=20', 'DOS=HIGH,UMB', ems ? 'DEVICE=C:\\DOS\\JEMMEX.EXE X=TEST I=TEST NOVME' : 'DEVICE=C:\\DOS\\HIMEMX.EXE', 'SHELL=C:\\COMMAND.COM C:\\ /E:512 /P=C:\\AUTOEXEC.BAT'].join('\n') + '\n'
  const bat = '@ECHO OFF\nPROMPT $P$G\nPATH C:\\DOS\n' + (sound ? 'SET BLASTER=A220 I5 D1 H5 T6\n' : '') + (mouse ? 'CTMOUSE\n' : '') + 'CLS\n' + auto
  const list = [['KERNEL.SYS'], ['COMMAND.COM']].map(([n]) => ({ path: n, data: r(n) })); list.push({ path: 'FDCONFIG.SYS', data: t(cfg) }, { path: 'AUTOEXEC.BAT', data: t(bat) }, ...['JEMMEX.EXE', 'HIMEMX.EXE', 'FDAPM.COM', 'CTMOUSE.EXE', 'MODE.COM'].map(n => ({ path: 'DOS/' + n, data: r(n) })), ...files)
  return harddisk(list, mb, 'C', r('bootsector.bin'))
}

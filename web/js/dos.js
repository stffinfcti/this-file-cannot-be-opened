// The free DOS plus whatever belongs on it, as a hard disk that starts by itself. The agent on the Sprite and the page build with this same file.
import { harddisk } from './fat.js'

export const PARTS = ['bootsector.bin', 'KERNEL.SYS', 'COMMAND.COM', 'JEMMEX.EXE', 'HIMEMX.EXE', 'FDAPM.COM', 'CTMOUSE.EXE', 'MODE.COM']
const text = s => Uint8Array.from(s.replace(/\n/g, '\r\n'), c => c.charCodeAt(0) & 255)

// parts: {name: bytes}; files: [{path, data, date}]; ems: expanded memory, as many programs of 1993 wanted it; auto: lines for the start file
export function dos(parts, { files = [], ems = false, mouse = false, sound = true, auto = '', mb = 20 } = {}) {
  const config =
    [
      'LASTDRIVE=Z',
      'FILES=40',
      'BUFFERS=20',
      'DOS=HIGH,UMB',
      ems ? 'DEVICE=C:\\DOS\\JEMMEX.EXE X=TEST I=TEST NOVME' : 'DEVICE=C:\\DOS\\HIMEMX.EXE',
      'SHELL=C:\\COMMAND.COM C:\\ /E:512 /P=C:\\AUTOEXEC.BAT',
    ].join('\n') + '\n'
  const start =
    '@ECHO OFF\nPROMPT $P$G\nPATH C:\\DOS\n' + (sound ? 'SET BLASTER=A220 I5 D1 H5 T6\n' : '') + (mouse ? 'CTMOUSE\n' : '') + 'CLS\n' + auto
  return harddisk(
    [
      { path: 'KERNEL.SYS', data: parts['KERNEL.SYS'] },
      { path: 'COMMAND.COM', data: parts['COMMAND.COM'] },
      { path: 'FDCONFIG.SYS', data: text(config) },
      { path: 'AUTOEXEC.BAT', data: text(start) },
      ...['JEMMEX.EXE', 'HIMEMX.EXE', 'FDAPM.COM', 'CTMOUSE.EXE', 'MODE.COM'].map(n => ({ path: 'DOS/' + n, data: parts[n] })),
      ...files,
    ],
    mb,
    'C',
    parts['bootsector.bin'],
  )
}

// The free DOS plus whatever belongs on it, as a disk that starts by itself.
import {harddisk} from './fat.mjs'; import {files} from './pc.mjs'; import fs from 'node:fs'
const D=new URL('../prog/dos/',import.meta.url).pathname, r=n=>new Uint8Array(fs.readFileSync(D+n)), t=s=>new Uint8Array(Buffer.from(s.replace(/\n/g,'\r\n'),'latin1'))
export function dos({dirs={},extra=[],ems=false,auto='',mouse=false,mb=20,env=''}={}){
  const cfg=['LASTDRIVE=Z','FILES=40','BUFFERS=20','DOS=HIGH,UMB',ems?'DEVICE=C:\\DOS\\JEMMEX.EXE X=TEST I=TEST NOVME '+(ems===true?'':ems):'DEVICE=C:\\DOS\\HIMEMX.EXE','SHELL=C:\\COMMAND.COM C:\\ /E:512 /P=C:\\AUTOEXEC.BAT'].join('\n')+'\n'
  const list=[{path:'KERNEL.SYS',data:r('KERNEL.SYS')},{path:'COMMAND.COM',data:r('COMMAND.COM')},{path:'FDCONFIG.SYS',data:t(cfg)},{path:'AUTOEXEC.BAT',data:t('@ECHO OFF\nPROMPT $P$G\nPATH C:\\DOS\n'+env+(mouse?'CTMOUSE\n':'')+'CLS\n'+auto)},
    ...['JEMMEX.EXE','HIMEMX.EXE','FDAPM.COM','CTMOUSE.EXE','MODE.COM'].map(n=>({path:'DOS/'+n,data:r(n)}))]
  for(const[to,from]of Object.entries(dirs))list.push(...files(from,to)); list.push(...extra); return harddisk(list,mb,'C',r('bootsector.bin'))
}

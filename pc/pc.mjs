// A period computer without a screen: start it, type, read what it shows, freeze it.
import {V86} from '../v86src/src/browser/starter.js'; import {get_charmap} from '../v86src/src/lib.js'; import {Screen} from './screen.mjs'; import fs from 'node:fs'; import path from 'node:path'; import {fileURLToPath} from 'node:url'
const here=path.dirname(fileURLToPath(import.meta.url)), P=path.join(here,'../prog')
const ab=u=>u.buffer.slice(u.byteOffset,u.byteOffset+u.byteLength)
export const wait=ms=>new Promise(r=>setTimeout(r,ms))
export async function pc({fda,hda,boot=0x231,mem=32,state}={}){
  const H=hda&&ab(hda); const scr=new Screen(get_charmap('cp437')); const e=new V86({wasm_path:path.join(here,'../v86src/build/v86.wasm'),memory_size:mem<<20,vga_memory_size:2<<20,screen:{adapter:scr},
    bios:{buffer:ab(fs.readFileSync(P+'/seabios.bin'))},vga_bios:{buffer:ab(fs.readFileSync(P+'/vgabios.bin'))},
    ...(fda&&{fda:{buffer:ab(fda)}}),...(hda&&{hda:{buffer:H}}),...(state&&{initial_state:{buffer:ab(state)}}),boot_order:boot,autostart:true,...(process.env.NOJIT&&{disable_jit:true}),disable_speaker:true})
  await new Promise(r=>e.add_listener('emulator-ready',r))
  const text=()=>scr.get_text_screen()
  const type=(s,d=12)=>e.keyboard_send_text(s,d)
  async function until(f,ms=20000,step=100){const t=Date.now();while(Date.now()-t<ms){const s=text().join('\n');if(f(s))return s;await wait(step)}return null}
  return {disk:()=>new Uint8Array(H),e,scr,png:f=>scr.png(f),text,type,until,scan:c=>e.keyboard_send_scancodes(c),stop:()=>e.destroy()}
}
export const files=(dir,to)=>{const out=[];const w=(d,t)=>{for(const n of fs.readdirSync(d)){const p=path.join(d,n),s=fs.statSync(p);s.isDirectory()?w(p,t+'/'+n):out.push({path:t+'/'+n,data:new Uint8Array(fs.readFileSync(p)),date:s.mtime})}};w(dir,to);return out}

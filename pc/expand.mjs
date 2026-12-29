// Microsoft COMPRESS files (names ending in $ or _): two old formats, both a small sliding window.
import fs from 'node:fs'; import path from 'node:path'
export function expand(b){ const sig=Buffer.from(b.slice(0,8)).toString('latin1'); let pos,out,last='',size
  if(sig==='SZDD\x88\xf0\x27\x33'){last=String.fromCharCode(b[9]);size=b[10]|b[11]<<8|b[12]<<16|b[13]<<24;pos=14}
  else if(sig==='SZ \x88\xf0\x27\x33\xd1'){size=b[8]|b[9]<<8|b[10]<<16|b[11]<<24;pos=12} else if(sig.startsWith('KWAJ')){const u=o=>b[o]|b[o+1]<<8;const m=u(8);if(m!==2&&m!==0)throw Error('KWAJ method '+m);pos=u(10);const f=u(12);let h=14,name='';if(f&1){size=u(h)+u(h+2)*65536;h+=4}if(f&2)h+=2;if(f&4)h+=2+u(h);const z=()=>{let t='';while(b[h])t+=String.fromCharCode(b[h++]);h++;return t};if(f&8)name=z();if(f&16)name+='.'+z();if(m===0)return{data:b.slice(pos),name};size??=1<<24;var full=name}
  else return null
  out=new Uint8Array(size);let n=0;const w=new Uint8Array(4096).fill(32);let i=sig.startsWith('SZDD')?4096-16:4096-18
  while(pos<b.length&&n<size){let c=b[pos++];for(let k=0;k<8&&n<size&&pos<b.length;k++){if(c>>k&1){w[i]=out[n++]=b[pos++];i=i+1&4095}else{let m=b[pos++],l=b[pos++];m|=(l&0xF0)<<4;l=(l&15)+3;while(l--&&n<size){w[i]=out[n++]=w[m];m=m+1&4095;i=i+1&4095}}}}
  return {data:out.slice(0,n),last,name:full}
}

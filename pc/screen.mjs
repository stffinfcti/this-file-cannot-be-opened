// A screen nobody looks at: keeps the letters, their colours and the picture, and can draw both as a PNG.
import zlib from 'node:zlib'; import fs from 'node:fs'
globalThis.ImageData??=class{constructor(d,w,h){this.data=d;this.width=w;this.height=h}}
export class Screen{
  constructor(charmap){this.charmap=charmap;this.graphical=false;this.w=this.h=0;this.set_size_text(80,25);this.font=null;this.layers=null;this.frames=0}
  put_char(r,c,ch,blink,bg,fg){const i=r*this.cols+c;this.ch[i]=ch;this.bg[i]=bg;this.fg[i]=fg}
  destroy(){} pause(){} continue(){} set_scale(){} clear_text_state(){} clear_screen(){} update_cursor_scanline(s,e){this.cur=[s,e]} set_font_page(){}
  set_mode(g){this.graphical=g} set_font_bitmap(height,w9,dbl,c8,bitmap){this.font={height,bitmap:Uint8Array.from(bitmap)}}
  set_size_text(c,r){if(c===this.cols&&r===this.rows)return;this.cols=c;this.rows=r;this.ch=new Uint8Array(c*r);this.bg=new Uint32Array(c*r);this.fg=new Uint32Array(c*r)}
  set_size_graphical(w,h){this.w=w;this.h=h} update_cursor(r,c){this.cr=r;this.cc=c}
  update_buffer(l){this.layers=l;this.frames++}
  get_text_row(y){return Array.from(this.ch.subarray(y*this.cols,(y+1)*this.cols),c=>this.charmap[c]).join('')}
  get_text_screen(){return Array.from({length:this.rows},(_,i)=>this.get_text_row(i))}
  rgb(){
    if(this.graphical){this.fill&&this.fill();const out=Buffer.alloc(this.w*this.h*3);for(const l of this.layers||[]){const d=l.image_data.data,W=l.image_data.width;for(let y=0;y<l.buffer_height;y++)for(let x=0;x<l.buffer_width;x++){const s=((y+l.buffer_y)*W+x+l.buffer_x)*4,o=((y+l.screen_y)*this.w+x+l.screen_x)*3;if(o+2<out.length&&x+l.screen_x<this.w){out[o]=d[s];out[o+1]=d[s+1];out[o+2]=d[s+2]}}}return{w:this.w,h:this.h,data:out}}
    const F=this.font,fh=F?F.height:16,w=this.cols*8,h=this.rows*fh,out=Buffer.alloc(w*h*3);if(!F)return{w,h,data:out}
    for(let r=0;r<this.rows;r++)for(let c=0;c<this.cols;c++){const i=r*this.cols+c;for(let y=0;y<fh;y++){const bits=F.bitmap[this.ch[i]*32+y];for(let x=0;x<8;x++){const v=bits>>(7-x)&1?this.fg[i]:this.bg[i],o=((r*fh+y)*w+c*8+x)*3;out[o]=v>>16;out[o+1]=v>>8;out[o+2]=v}}}return{w,h,data:out}}
  png(file){const{w,h,data}=this.rgb();const raw=Buffer.alloc((w*3+1)*h);for(let y=0;y<h;y++)data.copy(raw,y*(w*3+1)+1,y*w*3,(y+1)*w*3)
    const crcT=Screen.t??=Uint32Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0});const crc=b=>{let c=~0;for(const x of b)c=crcT[(c^x)&255]^c>>>8;return ~c>>>0}
    const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),l=Buffer.alloc(4),e=Buffer.alloc(4);l.writeUInt32BE(d.length);e.writeUInt32BE(crc(b));return Buffer.concat([l,b,e])}
    const H=Buffer.alloc(13);H.writeUInt32BE(w,0);H.writeUInt32BE(h,4);H[8]=8;H[9]=2;fs.writeFileSync(file,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',H),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]))}
}

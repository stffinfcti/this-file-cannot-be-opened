// Draws the living screen into the photograph: the picture is bent over the glass of the tube exactly where Blender put it,
// and its colours light up the plastic around it.
const VS = `attribute vec2 p,t;varying vec2 v,b;void main(){v=t;b=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}`
const FS = `precision highp float;varying vec2 v,b;uniform sampler2D img,photo;uniform vec4 box;uniform vec2 size;uniform float on,time,px;
float corner(vec2 q){q=abs(q*2.-1.);vec2 e=smoothstep(vec2(1.),vec2(.985,.98),q);vec2 d=max(q-vec2(.94,.92),0.)/vec2(.06,.08);return e.x*e.y*smoothstep(1.,.9,length(d));}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
void main(){
  vec2 q=v; float w=clamp(on*3.,0.,1.),h=clamp(on*2.4-.55,0.,1.); vec2 z=(q-.5)/vec2(max(w,.001),max(h*h,.004))*vec2(1.045,1.05)+.5; float inside=step(0.,z.x)*step(z.x,1.)*step(0.,z.y)*step(z.y,1.);
  vec2 g=z*size; vec2 f=fract(g)-.5; vec2 s=(floor(g)+.5+clamp(f*px*1.15,-.5,.5))/size;               // sharp dots, soft edges
  vec3 c=lin(texture2D(img,s).rgb); vec2 o=1./size;
  vec3 h2=vec3(0.); h2+=lin(texture2D(img,z+o*vec2(1.6,0.)).rgb)+lin(texture2D(img,z-o*vec2(1.6,0.)).rgb)+lin(texture2D(img,z+o*vec2(0.,1.4)).rgb)+lin(texture2D(img,z-o*vec2(0.,1.4)).rgb); c=c*.88+h2*.045;
  float lines=size.y<260.?size.y*2.:size.y; float amt=smoothstep(1.4,2.6,px*size.y/lines); float y=z.y*lines; c*=1.-amt*.34*(.5+.5*cos(6.28318*y));   // the beam's lines, only when there is room for them
  c*=1.+.025*sin(z.y*7.-time*5.); c*=1.12-.22*dot(q*2.-1.,q*2.-1.)*.5; c+=vec3(.9,.95,1.)*(1.-h)*step(.02,on)*2.*exp(-abs(q.y-.5)*60.*(1.+h*4.));
  float m=corner(q),a=smoothstep(0.,.6,m)*clamp(on*4.,0.,1.);        // outside the picture the photograph shows through
  vec3 glass=lin(texture2D(photo,mix(box.xy,box.zw,b)).rgb); gl_FragColor=vec4(pow(max(c,0.)*inside*m*step(.004,on)*1.06+glass*(1.-.45*clamp(on,0.,1.)),vec3(1./2.2))*a,a);}`
export class Tube {
  constructor(canvas, map) {
    this.c = canvas
    const gl = (this.gl = canvas.getContext('webgl', {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: true,
    }))
    this.on = 0
    this.t0 = performance.now()
    const sh = (k, s) => {
      const o = gl.createShader(k)
      gl.shaderSource(o, s)
      gl.compileShader(o)
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o))
      return o
    }
    const p = (this.p = gl.createProgram())
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS))
    gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS))
    gl.linkProgram(p)
    gl.useProgram(p)
    this.u = n => gl.getUniformLocation(p, n)
    const x = map.grid.flat().map(a => a[0]),
      y = map.grid.flat().map(a => a[1])
    this.box = [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]
    const R = map.grid.length,
      C = map.grid[0].length,
      v = [],
      idx = [],
      [x0, y0, x1, y1] = this.box
    map.grid.forEach((row, j) => row.forEach((a, i) => v.push((a[0] - x0) / (x1 - x0), (a[1] - y0) / (y1 - y0), i / (C - 1), j / (R - 1))))
    for (let j = 0; j < R - 1; j++)
      for (let i = 0; i < C - 1; i++) {
        const a = j * C + i
        idx.push(a, a + 1, a + C, a + 1, a + C + 1, a + C)
      }
    this.n = idx.length
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW)
    for (const [n, o] of [
      ['p', 0],
      ['t', 8],
    ]) {
      const l = gl.getAttribLocation(p, n)
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 16, o)
    }
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
    for (const [a, b] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, a, b)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]))
    this.w = this.h = 1
    this.avg = [0, 0, 0]
  }
  // the photograph the tube sits in: its reflections stay on the glass
  photo(img) {
    const gl = this.gl
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, (this.ph ??= gl.createTexture()))
    for (const [a, b] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, a, b)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img)
    gl.uniform1i(this.u('photo'), 1)
    gl.uniform4f(this.u('box'), ...this.box)
    gl.activeTexture(gl.TEXTURE0)
  }
  picture(p) {
    const gl = this.gl
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, p.w, p.h, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(p.data.buffer))
    this.w = p.w
    this.h = p.h
    let r = 0,
      g = 0,
      b = 0,
      n = 0
    const d = p.data
    for (let i = 0; i < d.length; i += 4 * 97) {
      r += d[i] * d[i]
      g += d[i + 1] * d[i + 1]
      b += d[i + 2] * d[i + 2]
      n++
    }
    this.avg = [r / n, g / n, b / n].map(x => x / 65025)
  }
  draw() {
    const gl = this.gl,
      c = this.c,
      k = Math.min(devicePixelRatio || 1, 2.5),
      w = Math.round(c.clientWidth * k),
      h = Math.round(c.clientHeight * k)
    if (c.width !== w || c.height !== h) {
      c.width = w
      c.height = h
    }
    gl.viewport(0, 0, w, h)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.uniform2f(this.u('size'), this.w, this.h)
    gl.uniform1f(this.u('on'), this.on)
    gl.uniform1f(this.u('time'), (performance.now() - this.t0) / 1000)
    gl.uniform1f(this.u('px'), h / this.h)
    gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0)
  }
}

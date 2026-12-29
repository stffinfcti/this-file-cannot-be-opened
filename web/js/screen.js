// What the old computer shows, kept as letters and as a picture. Works in Node (the agent reads it) and in the page (you see it).
globalThis.ImageData ??= class {
  constructor(d, w, h) {
    this.data = d
    this.width = w
    this.height = h
  }
}
const le = v => 0xff000000 | ((v & 255) << 16) | (v & 0xff00) | ((v >> 16) & 255) // 0xRRGGBB to a little-endian RGBA word
export class Screen {
  constructor(charmap) {
    this.charmap = charmap
    this.graphical = false
    this.changed = true
    this.font = null
    this.pageA = this.pageB = 0
    this.cur = [0, 0, false]
    this.cr = this.cc = 0
    this.fw = 9
    this.w = this.h = 0
    this.set_size_text(80, 25)
  }
  put_char(r, c, ch, flags, bg, fg) {
    const i = r * this.cols + c
    this.ch[i] = ch
    this.fl[i] = flags
    this.bg[i] = le(bg)
    this.fg[i] = le(fg)
    this.changed = true
  }
  destroy() {}
  pause() {}
  continue() {}
  set_scale() {}
  clear_screen() {}
  clear_text_state() {
    this.cols = this.rows = 0
  }
  set_mode(g) {
    this.graphical = g
    this.changed = true
  }
  set_font_bitmap(height, w9, dbl, copy8, bitmap) {
    this.font = { height, w9, copy8, bitmap: Uint8Array.from(bitmap) }
    this.fw = w9 ? 9 : 8
    this.changed = true
  }
  set_font_page(a, b) {
    this.pageA = a
    this.pageB = b
    this.changed = true
  }
  set_size_text(c, r) {
    if (c === this.cols && r === this.rows) return
    this.cols = c
    this.rows = r
    this.ch = new Uint8Array(c * r)
    this.fl = new Uint8Array(c * r)
    this.bg = new Uint32Array(c * r).fill(0xff000000)
    this.fg = new Uint32Array(c * r).fill(0xffaaaaaa)
    this.changed = true
  }
  set_size_graphical(w, h) {
    if (w === this.w && h === this.h) return
    this.w = w
    this.h = h
  }
  update_cursor_scanline(s, e, on) {
    this.cur = [s, e, on !== false]
    this.changed = true
  }
  update_cursor(r, c) {
    this.cr = r
    this.cc = c
    this.changed = true
  }
  update_buffer(layers) {
    this.layers = layers
    this.fresh = true
  }
  get_text_row(y) {
    let s = ''
    for (let i = y * this.cols, e = i + this.cols; i < e; i++) s += this.charmap[this.ch[i]]
    return s
  }
  get_text_screen() {
    return Array.from({ length: this.rows }, (_, i) => this.get_text_row(i))
  }
  text() {
    return this.graphical
      ? ''
      : this.get_text_screen()
          .map(l => l.trimEnd())
          .join('\n')
  }
  // the picture as RGBA; null when nothing changed since the last call
  draw(force) {
    if (this.graphical) {
      this.fill && this.fill()
      if (!this.w || !this.layers || !(force || this.fresh)) return null
      this.fresh = false
      const n = this.w * this.h
      if (!this.out || this.out.length !== n) this.out = new Uint32Array(n)
      for (const l of this.layers) {
        const im = l.image_data,
          d = im.data
        if (!d.byteLength) continue
        const src = new Uint32Array(d.buffer, d.byteOffset, d.byteLength >> 2),
          x0 = Math.max(0, -l.screen_x, -l.buffer_x),
          x1 = Math.min(l.buffer_width, this.w - l.screen_x, im.width - l.buffer_x)
        if (x1 <= x0) continue
        for (let y = 0; y < l.buffer_height; y++) {
          const Y = y + l.screen_y,
            sy = y + l.buffer_y
          if (Y < 0 || Y >= this.h || sy < 0 || sy >= im.height) continue
          const o = sy * im.width + l.buffer_x
          this.out.set(src.subarray(o + x0, o + x1), Y * this.w + l.screen_x + x0)
        }
      }
      return { w: this.w, h: this.h, data: new Uint8ClampedArray(this.out.buffer) }
    }
    const blink = Date.now() % 1067 < 533
    if (blink !== this.lit) {
      this.lit = blink
      this.changed = true
    }
    const F = this.font
    if (!F || !this.cols || !(force || this.changed)) return null
    this.changed = false
    const fw = this.fw,
      fh = F.height,
      w = this.cols * fw,
      h = this.rows * fh
    if (!this.out || this.out.length !== w * h) this.out = new Uint32Array(w * h)
    const o = this.out
    for (let r = 0, i = 0; r < this.rows; r++)
      for (let c = 0; c < this.cols; c++, i++) {
        const ch = this.ch[i],
          fl = this.fl[i],
          fg = this.fg[i],
          bg = this.bg[i],
          at = ((fl & 2 ? this.pageB : this.pageA) * 256 + ch) * 32,
          hide = fl & 1 && !blink,
          cursor = blink && this.cur[2] && r === this.cr && c === this.cc
        for (let y = 0; y < fh; y++) {
          let bits = hide ? 0 : F.bitmap[at + y],
            p = (r * fh + y) * w + c * fw
          if (cursor && y >= this.cur[0] && y <= this.cur[1]) bits = 0x1ff
          else bits = (bits << 1) | (F.copy8 && ch >= 0xc0 && ch <= 0xdf ? bits & 1 : 0)
          for (let x = 8; x > 8 - fw; x--) o[p++] = (bits >> x) & 1 ? fg : bg
        }
      }
    return { w, h, data: new Uint8ClampedArray(o.buffer) }
  }
}

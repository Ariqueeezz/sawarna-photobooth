// Efek kamera real-time memakai WebGL (shader), supaya mulus walau di laptop biasa.
const EFFECTS = [
  { id: 0, name: 'Normal' },
  { id: 1, name: '🤡 Muka Gendut' },
  { id: 2, name: '👽 Kepala Mini' },
  { id: 3, name: '🌀 Pusaran' },
  { id: 4, name: '🌊 Ombak' },
  { id: 5, name: '👯 Kembar' },
  { id: 6, name: '🪟 Ber-4' },
  { id: 7, name: '🔮 Kaleidoskop' },
  { id: 8, name: '🦒 Kurus Tinggi' },
  { id: 9, name: '🐡 Gepeng' },
  { id: 10, name: '🐟 Mata Ikan' },
  { id: 11, name: '🕹 Pixel' },
  { id: 12, name: '📺 Glitch' },
  { id: 13, name: '🍮 Jelly Goyang' },
];
const FILTERS = [
  { id: 0, name: 'Asli' },
  { id: 1, name: '🌅 Senja' },
  { id: 2, name: '🐚 Laut' },
  { id: 3, name: '📜 Jadul' },
  { id: 4, name: '⚫ Hitam Putih' },
  { id: 5, name: '🌴 Tropis' },
  { id: 6, name: '💥 Komik' },
  { id: 7, name: '🎨 Pop Art' },
  { id: 8, name: '🔥 Thermal' },
  { id: 9, name: '✏ Sketsa' },
];

const FX_VERT = `
attribute vec2 a_pos;
varying vec2 v_uv;
void main(){ v_uv = a_pos*0.5+0.5; gl_Position = vec4(a_pos,0.0,1.0); }`;

const FX_FRAG = `
precision highp float;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform float u_time;
uniform int u_fx;
uniform int u_flt;
uniform float u_mirror;
uniform sampler2D u_mask;
uniform sampler2D u_bg;
uniform int u_bgmode; // 0 = asli, 1 = gambar, 2 = blur
varying vec2 v_uv;

vec2 mirrorUV(vec2 uv){ return abs(mod(uv+1.0,2.0)-1.0); }
vec3 tex(vec2 uv){
  uv = mirrorUV(uv);
  vec3 c = texture2D(u_tex, uv).rgb;
  if(u_bgmode==0) return c;
  float m = smoothstep(0.3, 0.7, texture2D(u_mask, uv).r);
  vec3 b;
  if(u_bgmode==2){
    b = vec3(0.0);
    for(int i=0;i<16;i++){
      float a = float(i)*2.3999632; float r = 0.006*sqrt(float(i)+0.5)*3.0;
      b += texture2D(u_tex, clamp(uv+vec2(cos(a),sin(a))*r*vec2(u_res.y/u_res.x,1.0), 0.0, 1.0)).rgb;
    }
    b /= 16.0;
  } else {
    vec2 bu = uv; if(u_mirror>0.5) bu.x = 1.0-bu.x;
    b = texture2D(u_bg, bu).rgb;
  }
  return mix(b, c, m);
}
float luma(vec3 c){ return dot(c, vec3(0.299,0.587,0.114)); }
float rnd(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }

vec2 distort(vec2 uv){
  float asp = u_res.x/u_res.y;
  vec2 p = (uv-0.5)*vec2(asp,1.0);
  float r = length(p);
  if(u_fx==1){ float R=0.48; if(r<R){ p *= pow(r/R, 0.55)*0.9+0.1*(r/R); } }
  else if(u_fx==2){ float R=0.5; float k=r/R; if(k<1.0){ p *= mix(pow(max(k,0.001), -0.5), 1.0, smoothstep(0.55,1.0,k)); } }
  else if(u_fx==3){ float R=0.55; if(r<R){ float a=(1.0-r/R); a=a*a*(3.2+sin(u_time*1.5)*1.2); float s=sin(a), c=cos(a); p = mat2(c,-s,s,c)*p; } }
  else if(u_fx==4){ p.x += sin(p.y*18.0+u_time*3.0)*0.018; p.y += sin(p.x*12.0+u_time*2.2)*0.014; }
  else if(u_fx==5){ p.x = -abs(p.x); }
  else if(u_fx==6){ vec2 q = fract(uv*2.0); return q; }
  else if(u_fx==7){ float a = atan(p.y,p.x)+u_time*0.25; float seg = 6.2831853/8.0; a = mod(a, seg); a = abs(a-seg*0.5); p = vec2(cos(a),sin(a))*r; p += vec2(0.0,0.05); }
  else if(u_fx==8){ p.x *= 1.0 + 0.55*(1.0-smoothstep(0.0,0.6,abs(p.x))); }
  else if(u_fx==9){ p.y *= 1.0 + 0.6*(1.0-smoothstep(0.0,0.5,abs(p.y))); p.x *= 0.72; }
  else if(u_fx==10){ float k = 1.0+0.9*r*r; p /= k*0.82; }
  else if(u_fx==11){ float n = 70.0; vec2 cell = vec2(asp,1.0)/n; p = (floor(p/cell)+0.5)*cell; }
  else if(u_fx==13){ vec2 c = vec2(sin(u_time*1.7)*0.12, cos(u_time*1.3)*0.08); vec2 d=p-c; float rr=length(d); float R=0.42; if(rr<R){ float w = 1.0-rr/R; p -= d*w*w*(0.6+0.25*sin(u_time*5.0)); } }
  return p/vec2(asp,1.0)+0.5;
}

vec3 sampleFx(vec2 uv){
  if(u_fx==12){
    float g = step(0.92, rnd(vec2(floor(uv.y*30.0), floor(u_time*8.0))));
    vec2 o = vec2(0.012+g*0.04, 0.0);
    return vec3(tex(uv+o).r, tex(uv).g, tex(uv-o).b) * (0.92+0.08*sin(uv.y*u_res.y*1.5));
  }
  return tex(uv);
}

vec3 posterize(vec3 c, float n){ return floor(c*n+0.5)/n; }

vec3 thermal(float t){
  vec3 a = vec3(0.0,0.0,0.4), b=vec3(0.5,0.0,0.7), c=vec3(1.0,0.2,0.1), d=vec3(1.0,0.85,0.0), e=vec3(1.0,1.0,0.9);
  if(t<0.25) return mix(a,b,t/0.25);
  if(t<0.5) return mix(b,c,(t-0.25)/0.25);
  if(t<0.75) return mix(c,d,(t-0.5)/0.25);
  return mix(d,e,(t-0.75)/0.25);
}

void main(){
  vec2 uv = v_uv;
  if(u_mirror>0.5) uv.x = 1.0-uv.x;
  vec2 duv = distort(uv);
  vec3 col = sampleFx(duv);
  vec2 px = 1.0/u_res;

  if(u_flt==1){ // Senja
    col = col*vec3(1.12,1.0,0.82)+vec3(0.06,0.02,-0.02);
    col = mix(col, col*vec3(1.0,0.75,0.6), smoothstep(0.3,1.0,1.0-v_uv.y)*0.0);
    col = mix(col, vec3(1.0,0.6,0.3), 0.08*(v_uv.y));
  } else if(u_flt==2){ // Laut
    col = col*vec3(0.88,1.02,1.15)+vec3(-0.02,0.02,0.05);
  } else if(u_flt==3){ // Jadul
    float l = luma(col);
    col = vec3(l*1.07+0.08, l*0.92+0.05, l*0.72+0.02);
    col += (rnd(v_uv*u_res+u_time)-0.5)*0.09;
    float v = length(v_uv-0.5); col *= 1.0-smoothstep(0.35,0.8,v)*0.6;
  } else if(u_flt==4){ // B&W
    float l = luma(col); l = smoothstep(0.03,0.97,l); col = vec3(l);
  } else if(u_flt==5){ // Tropis
    float l = luma(col); col = mix(vec3(l), col, 1.55); col = (col-0.5)*1.12+0.53;
  } else if(u_flt==6 || u_flt==9){ // Komik / Sketsa (edge)
    float tl=luma(sampleFx(duv+vec2(-px.x, px.y)*1.5)), t=luma(sampleFx(duv+vec2(0.0,px.y)*1.5)), tr=luma(sampleFx(duv+px*1.5));
    float l=luma(sampleFx(duv+vec2(-px.x,0.0)*1.5)), r=luma(sampleFx(duv+vec2(px.x,0.0)*1.5));
    float bl=luma(sampleFx(duv-px*1.5)), b=luma(sampleFx(duv-vec2(0.0,px.y)*1.5)), br=luma(sampleFx(duv+vec2(px.x,-px.y)*1.5));
    float gx = -tl-2.0*l-bl+tr+2.0*r+br; float gy = -tl-2.0*t-tr+bl+2.0*b+br;
    float e = length(vec2(gx,gy));
    if(u_flt==6){
      vec3 c = posterize(mix(vec3(luma(col)), col, 1.4), 4.0);
      vec2 hp = gl_FragCoord.xy/6.0; float dots = step(length(fract(hp)-0.5), 0.35*(1.0-luma(col)));
      c *= 1.0 - dots*0.25;
      col = mix(c, vec3(0.05), smoothstep(0.25,0.5,e));
    } else {
      float s = 1.0-smoothstep(0.08,0.45,e);
      col = vec3(s)*vec3(0.98,0.96,0.92);
    }
  } else if(u_flt==7){ // Pop Art 2x2 warna
    float l = luma(col); float q = floor(l*3.0)/2.0;
    int qx = v_uv.x<0.5?0:1; int qy = v_uv.y<0.5?0:1;
    vec3 c1=vec3(1.0,0.2,0.5), c2=vec3(1.0,0.9,0.1), c3=vec3(0.1,0.7,1.0), c4=vec3(0.4,1.0,0.4);
    vec3 bgc = qx==0 ? (qy==0?c1:c3) : (qy==0?c2:c4);
    vec3 fgc = qx==0 ? (qy==0?c3:c2) : (qy==0?c4:c1);
    col = mix(bgc*0.25, fgc, q);
    if(q>0.9) col = vec3(1.0,0.97,0.9);
  } else if(u_flt==8){ // Thermal
    col = thermal(clamp(luma(col)*1.1,0.0,1.0));
  }
  gl_FragColor = vec4(clamp(col,0.0,1.0),1.0);
}`;

class FxRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
    if (!gl) throw new Error('WebGL tidak didukung browser ini');
    this.gl = gl;
    const sh = (type, src) => {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, FX_VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FX_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    this.prog = prog;
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    this.u = {};
    for (const n of ['u_tex', 'u_res', 'u_time', 'u_fx', 'u_flt', 'u_mirror', 'u_mask', 'u_bg', 'u_bgmode']) this.u[n] = gl.getUniformLocation(prog, n);
    this.fx = 0; this.flt = 0; this.mirror = true; this.bgmode = 0;
    const mk = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      return t;
    };
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    this.maskTex = mk(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array([255]));
    this.bgTex = mk(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255]));
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    this.t0 = performance.now();
  }
  setSource(video) { this.video = video; }
  // mask: Uint8Array grayscale (255 = orang)
  setMask(data, w, h) {
    const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, w, h, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, data);
  }
  resetMask() { this.setMask(new Uint8Array([255]), 1, 1); }
  // mode: 0 asli, 1 gambar (canvas), 2 blur
  setBackground(mode, canvas) {
    this.bgmode = mode;
    if (mode === 1 && canvas) { const gl = this.gl; gl.bindTexture(gl.TEXTURE_2D, this.bgTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, canvas); }
  }
  render() {
    const v = this.video, gl = this.gl;
    if (!v || v.readyState < 2 || !v.videoWidth) return false;
    if (this.canvas.width !== v.videoWidth || this.canvas.height !== v.videoHeight) {
      this.canvas.width = v.videoWidth; this.canvas.height = v.videoHeight;
    }
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.maskTex);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.bgTex);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    gl.uniform1i(this.u.u_tex, 0); gl.uniform1i(this.u.u_mask, 1); gl.uniform1i(this.u.u_bg, 2);
    gl.uniform1i(this.u.u_bgmode, this.bgmode);
    gl.uniform2f(this.u.u_res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.u.u_time, (performance.now() - this.t0) / 1000);
    gl.uniform1i(this.u.u_fx, this.fx);
    gl.uniform1i(this.u.u_flt, this.flt);
    gl.uniform1f(this.u.u_mirror, this.mirror ? 1 : 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    return true;
  }
  // Salin frame saat ini ke canvas 2D biasa
  snapshot() {
    this.render();
    const c = document.createElement('canvas');
    c.width = this.canvas.width; c.height = this.canvas.height;
    c.getContext('2d').drawImage(this.canvas, 0, 0);
    return c;
  }
}

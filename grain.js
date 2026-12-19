// The app's sandblasted green, drawn on the graphics card. Same ramp and shapes as Grain.swift.
// It only redraws when something changes. Without WebGL2 the CSS gradients stay visible.
(() => {
  const FRAG = `#version 300 es
precision highp float;
uniform vec2 size; uniform float ring, edge, progress, dpr; out vec4 o;
float h(uvec2 p){ p = p*uvec2(1597334673u,3812015801u); uint n=(p.x^p.y)*1597334673u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n)/4294967295.0*2.0-1.0; }
float n3(ivec2 q){ uvec2 p=uvec2(q+64); return h(p)+h(p+uvec2(7919u,0u))+h(p+uvec2(0u,104729u)); }
vec3 ramp(float t){
  vec3 a=vec3(4,38,26),b=vec3(9,92,56),c=vec3(26,158,88),d=vec3(92,212,138),e=vec3(214,248,222);
  return (t<.35?mix(a,b,t/.35):t<.62?mix(b,c,(t-.35)/.27):t<.82?mix(c,d,(t-.62)/.2):mix(d,e,(t-.82)/.18)); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y-gl_FragCoord.y); float u=px.x/size.x, v=px.y/size.y, t, alpha=1.0;
  if(ring>0.5){
    vec2 d=px-size/2.0; float r=length(d), R=size.x/2.0-1.0, I=R-size.x*.17;
    alpha=clamp(R-r+.5,0.,1.)*clamp(r-I+.5,0.,1.);
    float a=atan(d.x,-d.y)/6.2831853; if(a<0.) a+=1.;
    float q=a/max(progress,.001); if(q>1.||alpha==0.){ o=vec4(0); return; }
    t=.20+.24*q+.56*q*q*q;
  } else {
    if(u<edge){ float l=u/edge; t=.25+.15*l+.60*pow(l,4.5); }
    else { float r=(u-edge)/max(1.-edge,.001); t=.18+.50*pow(r,1.3); }
    t+=.05*(1.-v);
  }
  t+=.04*sin(u*2.3+v*1.7+.8)*cos(v*3.1-u*1.1);
  ivec2 p=ivec2(px/max(1.,dpr*.5)); float b=n3(p+ivec2(0,1));
  t+=(n3(p)*2.+n3(p+ivec2(1,0))+b)*.41*.085*(.55+.6*clamp(t,0.,1.));
  vec3 c=clamp((ramp(clamp(t,0.,1.))+b*9.)/255.,0.,1.);
  o=vec4(c*alpha,alpha);
}`;
  const VERT = `#version 300 es
in vec2 p; void main(){ gl_Position=vec4(p,0,1); }`;

  class Grain {
    constructor(canvas) {
      this.el = canvas;
      this.ring = canvas.dataset.grain === 'ring';
      this.edge = 0.75; this.progress = 0;
      const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: true });
      if (!gl) { canvas.hidden = true; return; }
      canvas.addEventListener('webglcontextlost', () => { canvas.style.visibility = 'hidden'; });
      const pr = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
        const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { this.gl = null; canvas.hidden = true; return; }
      gl.useProgram(pr);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const at = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      this.u = Object.fromEntries(['size', 'ring', 'edge', 'progress', 'dpr'].map(k => [k, gl.getUniformLocation(pr, k)]));
      new ResizeObserver(() => this.draw()).observe(canvas);
    }
    /** Redraws on the next frame, however many times it is asked. */
    draw() {
      if (!this.gl || this.due) return;
      this.due = requestAnimationFrame(() => {
        this.due = 0;
        const { gl, u, el } = this, d = Math.min(devicePixelRatio || 1, 2);
        const w = Math.round(el.clientWidth * d), h = Math.round(el.clientHeight * d);
        if (!w || !h) return;
        if (el.width !== w || el.height !== h) { el.width = w; el.height = h; }
        gl.viewport(0, 0, w, h);
        gl.uniform2f(u.size, w, h); gl.uniform1f(u.ring, this.ring ? 1 : 0); gl.uniform1f(u.edge, this.edge);
        gl.uniform1f(u.progress, this.progress); gl.uniform1f(u.dpr, d);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    }
  }
  window.Grain = Grain;
})();

// Canlı arka plan: siyah zeminde ısı haritası gibi yükselen kontur bantları ve dönen küre.
// window.Zemin.gec(sahne) sahneler arasında yumuşak geçer, Zemin.dalga(x, y) dokunulan yerden dalga yayar.
(() => {
  const tuval = document.getElementById("zemin");
  const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const bos = { gec() {}, dalga() {} };
  const gl = tuval.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) { document.body.classList.add("webglyok"); window.Zemin = bos; return; }

  const vs = "attribute vec2 a; void main(){ gl_Position = vec4(a, 0., 1.); }";
  const fs = `
  precision highp float;
  uniform vec2 u_boy;
  uniform float u_t, u_kenar, u_kure, u_tohum, u_soguk, u_dalgaT;
  uniform vec2 u_pencere;   // karanlık pencere: merkez y, yarı yükseklik
  uniform vec3 u_kureYer;   // küre: x, y, yarıçap
  uniform vec2 u_dalga;

  vec4 perm(vec4 x){ return mod(((x*34.)+1.)*x, 289.); }
  vec4 tis(vec4 r){ return 1.79284291400159 - .85373472095314*r; }
  float gurultu(vec3 v){
    const vec2 C = vec2(1./6., 1./3.);
    vec3 i = floor(v + dot(v, C.yyy)), x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz), l = 1. - g;
    vec3 i1 = min(g.xyz, l.zxy), i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx, x2 = x0 - i2 + C.yyy, x3 = x0 - .5;
    i = mod(i, 289.);
    vec4 p = perm(perm(perm(i.z + vec4(0., i1.z, i2.z, 1.)) + i.y + vec4(0., i1.y, i2.y, 1.)) + i.x + vec4(0., i1.x, i2.x, 1.));
    vec3 ns = .142857142857 * vec3(2., .5, 1.) - vec3(0., .5, 0.);
    ns = vec3(.285714285714, -.928571428571, .142857142857);
    vec4 j = p - 49.*floor(p*ns.z*ns.z);
    vec4 x_ = floor(j*ns.z), y_ = floor(j - 7.*x_);
    vec4 x = x_*ns.x + ns.yyyy, y = y_*ns.x + ns.yyyy, h = 1. - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy), b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0)*2. + 1., s1 = floor(b1)*2. + 1., sh = -step(h, vec4(0.));
    vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy, a1 = b1.xzyw + s1.xzyw*sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x), p1 = vec3(a0.zw, h.y), p2 = vec3(a1.xy, h.z), p3 = vec3(a1.zw, h.w);
    vec4 n = tis(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= n.x; p1 *= n.y; p2 *= n.z; p3 *= n.w;
    vec4 m = max(.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.);
    m = m*m;
    return 42.*dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  vec3 bant(vec3 c, vec3 r, float a, float b, float h){ return mix(c, r, smoothstep(a, b, h)); }

  vec3 rampa(float h){
    vec3 c = vec3(.086);
    c = bant(c, vec3(.150,.255,.095), .26, .40, h);
    c = bant(c, vec3(.306,.518,.173), .40, .49, h);
    c = bant(c, vec3(.957,.373,.322), .50, .545, h);
    c = bant(c, vec3(.545,.514,.976), .55, .61, h);
    c = bant(c, vec3(.725,.890,.984), .67, .79, h);
    c = bant(c, vec3(.384,.831,.875), .81, .90, h);
    c = bant(c, vec3(.150,.690,.740), .92, 1.05, h);
    vec3 s = vec3(.082,.080,.095);
    s = bant(s, vec3(.150,.120,.330), .26, .40, h);
    s = bant(s, vec3(.330,.330,.720), .40, .52, h);
    s = bant(s, vec3(.525,.702,.953), .53, .62, h);
    s = bant(s, vec3(.431,.573,.216), .64, .72, h);
    s = bant(s, vec3(.776,.925,.847), .74, .83, h);
    s = bant(s, vec3(.996,.784,.384), .86, 1.0, h);
    return mix(c, s, u_soguk);
  }

  void main(){
    vec2 p = (2.*gl_FragCoord.xy - u_boy)/u_boy.y;
    float t = u_t*.055;

    float dyas = u_dalgaT;
    float d = length(p - u_dalga);
    float dalga = .42*exp(-dyas*1.7)*exp(-pow((d - dyas*1.25)*5.5, 2.));

    vec2 w = vec2(gurultu(vec3(p*.65, t + u_tohum)), gurultu(vec3(p*.65 + 7.3, t - u_tohum)));
    float n = gurultu(vec3(p*vec2(.95, 1.25) + w*.38, t*1.3 + u_tohum*2.));
    float maske = smoothstep(u_pencere.y, u_pencere.y + .62, abs(p.y - u_pencere.x + w.x*.10));
    float h = maske*(.60 + .50*n)*u_kenar + dalga;
    vec3 c = rampa(h);

    if (u_kure > .001) {
      float R = u_kureYer.z*(.55 + .45*u_kure);
      vec2 q = (p - u_kureYer.xy)/R;
      float r = length(q);
      c += vec3(.10,.11,.24)*exp(-max(r - 1., 0.)*7.)*u_kure;
      if (r < 1.) {
        vec3 N = vec3(q, sqrt(1. - r*r));
        float a = u_t*.12 + u_tohum;
        N.xz = mat2(cos(a), -sin(a), sin(a), cos(a))*N.xz;
        float k = gurultu(N*1.15 + u_tohum) + .42*gurultu(N*2.5 - u_tohum + t);
        float hk = .42 + .52*k + dalga*.7;
        vec3 kc = rampa(hk)*(.45 + .55*pow(1. - r*r, .28));
        kc += vec3(.20,.24,.46)*pow(r, 9.)*.55;
        c = mix(c, kc, smoothstep(1., 1. - 5./(R*u_boy.y), r)*u_kure);
      }
    }

    float g = fract(sin(dot(gl_FragCoord.xy + fract(u_t)*61., vec2(12.9898, 78.233)))*43758.5453);
    c += (g - .5)*.075;
    gl_FragColor = vec4(c, 1.);
  }`;

  const derle = (tur, kod) => {
    const s = gl.createShader(tur);
    gl.shaderSource(s, kod); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  try {
    gl.attachShader(prog, derle(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, derle(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (hata) {
    console.error("Arka plan çizilemedi:", hata);
    document.body.classList.add("webglyok"); window.Zemin = bos; return;
  }
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(prog, "a");
  gl.enableVertexAttribArray(a);
  gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = {};
  for (const ad of ["boy", "t", "kenar", "kure", "tohum", "soguk", "dalgaT", "pencere", "kureYer", "dalga"])
    u[ad] = gl.getUniformLocation(prog, "u_" + ad);

  const VARSAYILAN = { kenar: 1, kure: 0, tohum: 0, soguk: 0, py: 0, ph: 0.42, kx: 0, ky: 0, kr: 0.45 };
  const simdi = { ...VARSAYILAN }, hedef = { ...VARSAYILAN };
  let dx = 0, dy = 0, dalgaZamani = -99, zaman = 0, once = performance.now();

  const boyutla = () => {
    const o = Math.min(devicePixelRatio || 1, 1.4) * (innerWidth > 1200 ? 0.75 : 1);
    tuval.width = Math.round(innerWidth * o);
    tuval.height = Math.round(innerHeight * o);
    gl.viewport(0, 0, tuval.width, tuval.height);
  };
  addEventListener("resize", boyutla);
  boyutla();

  const ciz = (ms) => {
    const dt = Math.max(0, Math.min((ms - once) / 1000, 0.1));
    once = ms;
    zaman += azHareket ? dt * 0.12 : dt;
    const k = 1 - Math.exp(-dt * 3.2);
    for (const ad in hedef) simdi[ad] += (hedef[ad] - simdi[ad]) * k;
    gl.uniform2f(u.boy, tuval.width, tuval.height);
    gl.uniform1f(u.t, zaman + 20);
    gl.uniform1f(u.kenar, simdi.kenar);
    gl.uniform1f(u.kure, simdi.kure);
    gl.uniform1f(u.tohum, simdi.tohum);
    gl.uniform1f(u.soguk, simdi.soguk);
    gl.uniform1f(u.dalgaT, Math.min((ms - dalgaZamani) / 1000, 30));
    gl.uniform2f(u.pencere, simdi.py, simdi.ph);
    gl.uniform3f(u.kureYer, simdi.kx, simdi.ky, simdi.kr);
    gl.uniform2f(u.dalga, dx, dy);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    requestAnimationFrame(ciz);
  };
  requestAnimationFrame(ciz);

  window.Zemin = {
    gec(sahne) { Object.assign(hedef, VARSAYILAN, sahne); },
    dalga(x, y) {
      if (azHareket) return;
      dx = (2 * x - innerWidth) / innerHeight;
      dy = (innerHeight - 2 * y) / innerHeight;
      dalgaZamani = performance.now();
    },
  };
})();

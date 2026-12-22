// ─────────────────────────────────────────────────────────────
// Moteur : petit socle WebGL2 (programmes, textures, cibles)
// ─────────────────────────────────────────────────────────────
const $ = (id) => document.getElementById(id);
const canvas = $('c');
const gl = canvas.getContext('webgl2', {
  antialias: false, alpha: false, depth: false, stencil: false,
  powerPreference: 'high-performance',
});
const EXT = {};
if (gl) {
  EXT.cbf = gl.getExtension('EXT_color_buffer_float');
  EXT.cbhf = gl.getExtension('EXT_color_buffer_half_float');
  EXT.fl = gl.getExtension('OES_texture_float_linear');
  EXT.par = gl.getExtension('KHR_parallel_shader_compile');
  EXT.dbg = gl.getExtension('WEBGL_debug_renderer_info');
}
const GPU = gl ? String(gl.getParameter(EXT.dbg ? EXT.dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : '';
// Réglages d'essai dans l'adresse : ?q=1..3 et ?sans32=1
const params = new URLSearchParams(location.search);
const SANS32 = !EXT.cbf || params.has('sans32'); // vieux téléphones : pas de cible 32 bits, on passe en 16
const COMPATIBLE = !!(gl && (EXT.cbf || EXT.cbhf));
const TELEPHONE = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) < 820;
const NIVEAU = +params.get('q') || (/RTX|GTX 1[06-9]|Radeon RX|Apple M|Arc/i.test(GPU) && !TELEPHONE ? 3 : /Adreno[^\d]*[78]\d\d|Immortalis|Mali-G7[1-9]\d/i.test(GPU) ? 2 : TELEPHONE || /Mali|Adreno|PowerVR|SwiftShader|llvmpipe/i.test(GPU) ? 1 : 2);

const programmes = [];
function programme(nom, vs, fs) {
  const p = gl.createProgram();
  const mk = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src.trim());
    gl.compileShader(s);
    gl.attachShader(p, s);
    return s;
  };
  const v = mk(gl.VERTEX_SHADER, vs), f = mk(gl.FRAGMENT_SHADER, fs);
  gl.linkProgram(p);
  const P = { p, v, f, nom, u: null };
  programmes.push(P);
  return P;
}
function estPret(P) {
  if (P.u) return true;
  return EXT.par ? gl.getProgramParameter(P.p, EXT.par.COMPLETION_STATUS_KHR) : true;
}
function finir(P) {
  if (P.u) return;
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) {
    const log = [gl.getShaderInfoLog(P.v), gl.getShaderInfoLog(P.f), gl.getProgramInfoLog(P.p)].join('\n');
    throw new Error('Programme ' + P.nom + ' : ' + log);
  }
  P.u = {};
  const n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) {
    const a = gl.getActiveUniform(P.p, i);
    const nom = a.name.replace('[0]', '');
    P.u[nom] = { l: gl.getUniformLocation(P.p, a.name), t: a.type };
  }
}
// Envoie les valeurs ; les textures prennent une unité libre à chaque appel.
function utiliser(P, vals) {
  finir(P);
  gl.useProgram(P.p);
  let unite = 0;
  for (const k in vals) {
    const u = P.u[k];
    if (!u) continue;
    const v = vals[k];
    switch (u.t) {
      case gl.FLOAT: v.length ? gl.uniform1fv(u.l, v) : gl.uniform1f(u.l, v); break;
      case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break;
      case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break;
      case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break;
      case gl.FLOAT_MAT3: gl.uniformMatrix3fv(u.l, false, v); break;
      case gl.INT: case gl.BOOL: gl.uniform1i(u.l, v); break;
      case gl.UNSIGNED_INT: gl.uniform1ui(u.l, v); break;
      default:
        gl.activeTexture(gl.TEXTURE0 + unite);
        gl.bindTexture(v.cible, v.t);
        gl.uniform1i(u.l, unite++);
    }
  }
}
const vaoVide = gl && gl.createVertexArray();
function plein() { gl.bindVertexArray(vaoVide); gl.drawArrays(gl.TRIANGLES, 0, 3); }

const FORMATS = gl && {
  '8': [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE],
  '16': [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT],
  '32': [SANS32 ? gl.RGBA16F : gl.RGBA32F, gl.RGBA, gl.FLOAT],
};
function texture(w, h, f, o = {}) {
  const [i, fo, ty] = FORMATS[f];
  const t = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, t);
  const niv = o.mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  gl.texStorage2D(gl.TEXTURE_2D, niv, i, w, h);
  const lin = f === '32' ? gl.NEAREST : gl.LINEAR;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mips ? gl.LINEAR_MIPMAP_LINEAR : lin);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, lin);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, o.rep ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, o.rep && o.rep !== 'x' ? gl.REPEAT : gl.CLAMP_TO_EDGE);
  return { t, w, h, cible: gl.TEXTURE_2D, fo, ty };
}
function cible(w, h, f, o = {}) {
  const n = o.n || 1, tex = [];
  const fb = gl.createFramebuffer();
  for (let i = 0; i < n; i++) tex.push(texture(w, h, f, o));
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  tex.forEach((x, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, x.t, 0));
  if (n > 1) gl.drawBuffers(tex.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
  return { fb, w, h, tex, t: tex[0] };
}
function detruire(c) { if (!c) return; gl.deleteFramebuffer(c.fb); c.tex.forEach((x) => gl.deleteTexture(x.t)); }
function vers(c) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, c ? c.fb : null);
  gl.viewport(0, 0, c ? c.w : canvas.width, c ? c.h : canvas.height);
}
function mips(t) { gl.bindTexture(t.cible, t.t); gl.generateMipmap(t.cible); }

// ── maths ──
const V = {
  add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: (a) => Math.hypot(a[0], a[1], a[2]),
  norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
  mix: (a, b, k) => a.map((x, i) => x + (b[i] - x) * k),
};
// Rotation de v autour de l'axe k (unitaire)
function tourner(v, k, a) {
  const c = Math.cos(a), s = Math.sin(a), d = V.dot(k, v) * (1 - c), x = V.cross(k, v);
  return [v[0] * c + x[0] * s + k[0] * d, v[1] * c + x[1] * s + k[1] * d, v[2] * c + x[2] * s + k[2] * d];
}
const borne = (x, a, b) => Math.min(b, Math.max(a, x));
const doux = (a, b, x) => { const t = borne((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const melange = (a, b, k) => a + (b - a) * k;
// Courbe passant par des repères [temps, valeurs...] (Catmull-Rom non uniforme)
function courbe(t, reps) {
  const n = reps.length;
  if (t <= reps[0][0]) return reps[0].slice(1);
  if (t >= reps[n - 1][0]) return reps[n - 1].slice(1);
  let i = 0;
  while (t > reps[i + 1][0]) i++;
  const p1 = reps[i], p2 = reps[i + 1], p0 = reps[Math.max(0, i - 1)], p3 = reps[Math.min(n - 1, i + 2)];
  const d = p2[0] - p1[0], u = (t - p1[0]) / d, u2 = u * u, u3 = u2 * u, r = [];
  for (let k = 1; k < p1.length; k++) {
    const m1 = i === 0 ? 0 : ((p2[k] - p0[k]) / (p2[0] - p0[0])) * d;
    const m2 = i + 2 >= n ? 0 : ((p3[k] - p1[k]) / (p3[0] - p1[0])) * d;
    r.push((2 * u3 - 3 * u2 + 1) * p1[k] + (u3 - 2 * u2 + u) * m1 + (-2 * u3 + 3 * u2) * p2[k] + (u3 - u2) * m2);
  }
  return r;
}
// Caméra : position, cible → base droite / haut / avant (colonnes)
function camera(pos, vise, fov, roulis = 0, haut = [0, 1, 0]) {
  const f = V.norm(V.sub(vise, pos));
  let r = V.norm(V.cross(f, haut));
  let u = V.cross(r, f);
  if (roulis) { r = tourner(r, f, roulis); u = tourner(u, f, roulis); }
  return { pos, r, u, f, tf: Math.tan((fov * Math.PI) / 360) };
}
const mat = (c) => [...c.r, ...c.u, ...c.f];

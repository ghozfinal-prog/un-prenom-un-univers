// ─────────────────────────────────────────────────────────────
// Le film : horaires, caméras, réglages de lumière, légendes
// ─────────────────────────────────────────────────────────────
const H = { bang: 9, gal: 27, trou: 51, plan: 78, pays: 108, nuit: 144, fin: 174 };
const CHAPITRES = [0, 9, 27, 51, 78, 108, 146]; // débuts des chapitres, noms dans 05-langue.js
let A = null; // l'univers en cours
const reg = { n: 524176, pasTrou: 240, pasM: 170, pasN: 30, gaz: 1 };

const HORAIRES = [[1,4.6], [5,8], [12.6,17], [18.4,23.8], [30.5,35.5], [40,45], [55,59.6], [62.5,67.5], [80.5,85.2], [90,94.5], [96,101], [114,119], [130,135], [145,149.6], [165.5,171.5]];
function legendes(A) {
  const n = A.lettres.filter((c) => /\S/.test(c)).length, p = A.planete;
  const t = L.film({ n, lettres: L.nombres[n] || String(n), grains: nombre(reg.n), bras: L.nombres[A.gal.bras], planete: A.np, anneaux: p.anneaux, lunes: L.lunes[p.nbLunes], flore: L.flore[p.monde.id] });
  return HORAIRES.map(([a, b], i) => [a, b, t[i]]);
}

// Quand chaque lettre s'allume dans le ciel (calé sur la musique)
function horaireLettres(n) { const pas = n <= 8 ? 1.5 : n <= 16 ? .75 : .375; return { t0: 151.5, pas, duree: pas * n }; }

// ── regard du spectateur ──
const vue = { x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, zoom: 1, tenu: false };
function autour(c, centre) { // tourne autour d'un point
  const ax = -vue.x - vue.px * .05, ay = borne(vue.y + vue.py * .035, -1.35, 1.35);
  let r = V.mul(V.sub(c.pos, centre), vue.zoom), k = { ...c };
  const T = (v) => tourner(tourner(v, c.u, ax), tourner(c.r, c.u, ax), -ay);
  r = T(r); k.r = T(c.r); k.u = T(c.u); k.f = T(c.f); k.pos = V.add(centre, r); return k;
}
function surPlace(c) { // tourne la tête
  const ax = vue.x + vue.px * .05, ay = borne(-vue.y - vue.py * .03, -1.2, 1.2), k = { ...c }, h = [0, 1, 0];
  const T = (v) => tourner(tourner(v, h, ax), tourner(c.r, h, ax), ay);
  k.r = T(c.r); k.u = T(c.u); k.f = T(c.f); return k;
}

// ── préparation d'un univers ──
function preparerFilm(a) {
  A = a;
  // Ondes de la toile cosmique
  const R = hasard(a.cle + '|toile'); A.ondes = [];
  for (let i = 0; i < 18; i++) { const k = 4.6 + 12 * Math.pow(i / 17, 1.2), z = R() * 2 - 1, f = R() * 6.283, s = Math.sqrt(1 - z * z), am = .60 / k; A.ondes.push(s * Math.cos(f) * am, z * am, s * Math.sin(f) * am, k / am); }
  const p = a.planete, S = hasard(a.cle + '|scene');
  A.sol = V.norm([1, .10, .06]);
  A.axe = V.norm([Math.sin(p.incl) * .55, Math.cos(p.incl), Math.sin(p.incl)]);
  choisirRotation(a); A.trajet = choisirTrajet(S);
  A.leg = legendes(a);
  A.nLettres = a.lettres.filter((c) => /\S/.test(c)).length;
}
// Tourne la planète pour que des villes soient visibles au premier plan
function choisirRotation(a) {
  const w = 128, h = 64, c = cible(w, h, '32'), b = new Float32Array(w * h * 4); vers(c); utiliser(P_COPIE, { uT: Q.carte, uLod: 4 }); plein(); gl.readPixels(0, 0, w, h, gl.RGBA, gl.FLOAT, b); detruire(c);
  const z = A.axe, X = V.norm(V.cross(z, [.13, .2, 1])), Y = V.cross(z, X), cam = V.norm(camPlanete(82).pos); let best = [-1, 0];
  for (let k = 0; k < 36; k++) {
    const f = (k / 36) * 6.2832, co = Math.cos(-f), si = Math.sin(-f); let s = 0, terre = 0, tot = 0;
    for (let j = 6; j < h - 6; j += 2) for (let i = 0; i < w; i += 2) { const th = ((j + .5) / h) * Math.PI, ph = ((i + .5) / w - .5) * 6.2832, q = [Math.sin(th) * Math.cos(ph), Math.cos(th), Math.sin(th) * Math.sin(ph)]; const kx = co * q[0] + si * q[2], kz = -si * q[0] + co * q[2]; const P = V.add(V.add(V.mul(X, kx), V.mul(z, q[1])), V.mul(Y, kz)); const d = V.dot(P, cam); if (d > .38) { const o = (j * w + i) * 4; s += b[o + 3] * Math.sin(th) * (1 - b[o + 2] * .8); terre += b[o] > 0 ? Math.sin(th) : 0; tot += Math.sin(th); } }
    const n = s / (tot || 1) + .02 * Math.min(.6, terre / (tot || 1)); if (n > best[0]) best = [n, f];
  }
  A.phi = best[1];
}
// Choisit, parmi des centaines de vols au hasard, le plus beau
function choisirTrajet(R) {
  const n = 110, L = 13.2, ds = L / n; let best = null;
  for (let e = 0; e < 1400; e++) {
    let x = R() * TERRE.L, z = R() * TERRE.L, th = R() * 6.2832; const k0 = R.entre(-.13, .13), k1 = R.entre(-.13, .13), f = R() * 6.28, pts = [];
    // on part de la fin : l'arrivée doit être au-dessus de l'eau
    if (hauteur(x, z) > -.02) continue;
    const av = [Math.cos(th), Math.sin(th)]; let mxh = 0, eau = 0, m = 0, haut = 0, proche = 0;
    for (let a = -3; a <= 3; a++) { const c = Math.cos(th + a * .16), s = Math.sin(th + a * .16); for (let d = .35; d < 4.4; d += .4) { m++; const h = hauteur(x + c * d, z + s * d); if (h < 0) eau++; proche = Math.max(proche, (h - .1) / d); } let q = 0; for (let d = 4.6; d < 17; d += .6) q = Math.max(q, (hauteur(x + c * d, z + s * d) - .1) / d); haut += q / 7; mxh = Math.max(mxh, q); }
    let note = (eau / m) * 5 - Math.max(0, proche - .07) * 26 - Math.abs(haut - .075) * 14 - Math.max(0, mxh - .12) * 22;
    let cx = x, cz = z, ct = th; for (let i = 0; i <= n; i++) { pts.push([cx, cz, ct]); const s = i / n; cx -= Math.cos(ct) * ds; cz -= Math.sin(ct) * ds; ct += (k0 + k1 * Math.sin(s * 5 + f)) * ds * 1.7 * doux(0, .22, s); }
    pts.reverse(); let hc = 0, fl = 0, mont = 0, prec = null, terres = 0;
    for (let i = 0; i < n; i += 4) { const [a, b, t] = pts[i], h = Math.max(0, hauteur(a, b)), c = -Math.sin(t), s = Math.cos(t), w = i < n * .72 ? 1 : .35; hc += h * w; for (const d of [.9, 1.8, 3]) fl += (Math.min(2.2, Math.max(0, hauteur(a + c * d, b + s * d))) + Math.min(2.2, Math.max(0, hauteur(a - c * d, b - s * d)))) * w / 6; if (prec !== null) mont += Math.max(0, Math.abs(h - prec) - .10); prec = h; if (hauteur(a, b) > 0) terres++; }
    const q = n / 4; note += (fl / q) * 4.6 - (hc / q) * 2.6 - (mont / q) * 14 - Math.max(0, .35 - terres / q) * 4;
    if (!best || note > best.note) best = { note, pts, th };
  }
  if (!best) { best = { pts: Array.from({ length: n + 1 }, (_, i) => [i * ds, 0, 0]), th: 0 }; }
  // altitude : au-dessus du relief, lissée
  const N = best.pts.length; let alt = best.pts.map(([x, z, t], i) => { let h = 0; for (let k = -4; k <= 7; k++) { const p = best.pts[borne(i + k, 0, N - 1)]; for (const d of [-.16, 0, .16]) h = Math.max(h, hauteur(p[0] - Math.sin(p[2]) * d, p[1] + Math.cos(p[2]) * d)); } return h + melange(.27, .105, doux(.70, .95, i / N)); });
  for (let r = 0; r < 5; r++) alt = alt.map((_, i) => { let s = 0, w = 0; for (let k = -5; k <= 5; k++) { const p = Math.exp(-k * k / 12); s += alt[borne(i + k, 0, N - 1)] * p; w += p; } return s / w; });
  best.alt = alt; best.L = L; best.f = [Math.cos(best.th), 0, Math.sin(best.th)]; best.d = [-Math.sin(best.th), 0, Math.cos(best.th)];
  return best;
}
function surTrajet(s) { // s de 0 à 1
  const T = A.trajet, n = T.pts.length - 1, u = borne(s, 0, 1) * n, i = Math.min(n - 1, Math.floor(u)), f = u - i, g = (k) => T.pts[borne(k, 0, n)], a = (k) => T.alt[borne(k, 0, n)];
  const c = (p0, p1, p2, p3) => .5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f);
  return [c(g(i - 1)[0], g(i)[0], g(i + 1)[0], g(i + 2)[0]), c(a(i - 1), a(i), a(i + 1), a(i + 2)), c(g(i - 1)[1], g(i)[1], g(i + 1)[1], g(i + 2)[1])];
}

// ── caméras ──
const recul = () => Math.max(1, 1.28 / aspect());
const aspect = () => canvas.width / canvas.height;
function camTitre(t) { const z = 13 * recul(); return camera([0, 0, z], [0, 0, 0], 45); }
function camGrains(t) {
  if (t < H.bang) { const c = camera([0, 0, courbe(t, [[0, 13 * recul()], [3, 13 * recul()], [8.6, 9.5]])[0]], [0, 0, 0], 45); return c; }
  const k = courbe(t, [
    // temps, x, y, z, visée x, y, z, fov
    [9, 0, 0, 9.5, 0, 0, 0, 52], [12, 1.4, .6, 14.5, 0, 0, 0, 56], [17, 9, 3, 14, 0, 0, 0, 54], [23, 17, 6, 8, 0, 0, -1, 50], [28, 20, 10, -3, 0, 0, 0, 48],
    [34, 13, 17, -17, 0, -.5, 0, 46], [40, -8, 13, -19, 0, -.6, 0, 44], [45, -17, 4.6, -6, 0, 0, 0, 46], [48.5, -8.5, 1.55, 2.2, 0, .1, 0, 54], [51, -.7, .10, .5, 0, 0, 0, 74]]);
  const r = t > 27 && t < 47 ? Math.max(1, recul() * .85) : 1;
  return camera([k[0] * r, k[1] * r, k[2] * r], [k[3], k[4], k[5]], k[6], courbe(t, [[9, 0], [20, .12], [32, -.06], [45, .10], [51, .5]])[0]);
}
function camTrou(t) {
  const i = A.trou.incl; const [r, el, az, vise, fov] = courbe(t, [[51, 34, i + .10, -.9, 0, 46], [57, 21, i, -.35, 0, 46], [64, 13.5, i * .62, .55, .0, 48], [70, 9.2, i * 1.5, 1.45, 0, 54], [74, 5.2, .42, 2.1, 0, 66], [77.4, 1.16, .55, 2.55, 0, 84]]);
  const p = [r * Math.cos(el) * Math.cos(az), r * Math.sin(el), r * Math.cos(el) * Math.sin(az)]; return camera(p.map((x) => x * (r > 8 ? Math.max(1, recul() * .8) : 1)), [0, vise, 0], fov, A.trou.roulis * (1 - doux(70, 77, t) * .5));
}
function camPlanete(t) {
  const [d, a, el, lx, ly, fov, ro] = courbe(t, [[78, 2.30, .13, .10, .52, .10, 40, .0], [84, 2.5, .395, .10, .56, .07, 40, .05], [88, 2.8, .66, .16, .42, .04, 40, .10], [94, 3.8, 1.35, .30, .05, 0, 40, .12], [100, 3.0, 2.0, .26, 0, .10, 42, .05], [104.5, 1.62, 2.36, .16, 0, .42, 50, 0], [108, 1.045, 2.5, .12, 0, .85, 60, 0]]);
  const s = A.sol, b = V.norm(V.cross(s, [0, 1, 0])), u = V.cross(b, s); // angle depuis l'ombre
  const dir = V.add(V.add(V.mul(s, -Math.cos(a) * Math.cos(el)), V.mul(b, Math.sin(a) * Math.cos(el))), V.mul(u, Math.sin(el)));
  const pos = V.mul(dir, d * (t < 101 ? Math.max(1, recul() * .8) : 1)), f = V.norm(V.mul(dir, -1)), r = V.norm(V.cross(f, [0, 1, 0])), h = V.cross(r, f);
  const v = V.add(V.add([0, 0, 0], V.mul(r, lx * d * .55)), V.mul(h, ly * d)); return camera(pos, v, fov, ro);
}
function avanceePays(t) { return courbe(t, [[108, 0], [112, .085], [120, .315], [130, .610], [139, .860], [146, .975], [152, .997], [160, 1]])[0]; }
function camPays(t) {
  const s = avanceePays(t), p = surTrajet(s), T = A.trajet; const e = Math.min(.999, s + .001 + .085 * (1 - doux(.88, 1, s))), q = surTrajet(e);
  let dir = V.norm([q[0] - p[0], 0, q[2] - p[2]]); const fin = doux(.86, .985, s); dir = V.norm(V.mix(dir, T.f, fin));
  const chute = 1 - doux(108, 116.5, t); p[1] += chute * chute * 3.6 + .004 * Math.sin(t * .8) * fin;
  const s2 = surTrajet(Math.min(1, s + .10)), s1 = surTrajet(s + .001), s0 = surTrajet(Math.max(0, s - .05)); const d1 = Math.atan2(s2[2] - s1[2], s2[0] - s1[0]), d0 = Math.atan2(s1[2] - s0[2] + 1e-6, s1[0] - s0[0] + 1e-6); let vir = d1 - d0; vir = Math.atan2(Math.sin(vir), Math.cos(vir));
  const pit = courbe(t, [[108, -.42], [113, -.24], [119, -.10], [132, -.045], [143, .010], [150, .020], [174, .020]])[0];
  return camera(p, V.add(p, [dir[0], Math.tan(pit), dir[2]]), courbe(t, [[108, 62], [120, 58], [140, 52], [152, 50]])[0], borne(vir * .55, -.32, .32) * (1 - fin));
}

// ── lumière du pays ──
const rad = Math.PI / 180;
const KH = .0032;
function masseAir(e) { const d = Math.max(e / rad, -1.2); return 1 / (Math.sin(Math.max(e, -.02)) + .15 * Math.pow(d + 3.885, -1.253)); }
function lumiereSol(e) { const m = A.planete.monde, x = Math.min(38, masseAir(e)); return m.tau.map((t, i) => m.soleil[i] * Math.exp(-(t * 1.35 + m.abs[i] + .010) * x * .92) * doux(-1.6 * rad, .8 * rad, e)); }
function heurePays(t) { return courbe(t, [[108, 21], [116, 15], [124, 9.5], [131, 5.0], [136, 1.6], [140, -1.6], [145, -7], [151, -14.5], [160, -18]])[0] * rad; }

function uniformesMonde() { const m = A.planete.monde; return { uPl: m.plante, uPl2: m.plante2, uRo: m.roche, uRo2: m.roche2, uSa: m.sable, uNe: m.neige, uEa: m.eau, uTau: m.tau, uAbs: m.abs }; }

// ── rendu de chaque scène ; renvoie les réglages de finition ──
const F0 = { halo: .10, expo: 1, fondu: 1, bandes: 1, grain: .035, flash: [0, 0, 0], vis: 0, astre: [0, 0], sol: [1, 1, 1], ca: .0 };
const base = (c) => ({ uPos: c.pos, uCam: mat(c), uTF: c.tf, uAsp: aspect(), uHt: CIB.h });
function dessinerGrains(P, u, n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); utiliser(P, u); gl.bindVertexArray(vaoVide); gl.drawArrays(gl.POINTS, 0, n); gl.disable(gl.BLEND); }

function scGrains(t, titre) {
  let c = titre ? camTitre(t) : camGrains(t); const centre = [0, titre ? 0 : 0, 0];
  if (titre) { c = autour(c, centre); } else c = t > 48.5 ? c : autour(c, centre);
  const T = titre ? 0 : t, g = A.gal, R = { ...F0 };
  const apres = T >= H.bang, tb = T - H.bang, mel = apres ? doux(H.gal, H.gal + 9, T) : 0; const coeur = doux(47.5, 51, T);
  // secousse
  if (!titre) { const s = (doux(5.2, 7.8, T) * (1 - doux(7.8, 8.0, T)) * .05 + (apres ? Math.exp(-tb * 1.1) * .16 : 0)); c.pos = V.add(c.pos, [Math.sin(T * 47) * s, Math.sin(T * 39 + 1) * s, 0]); }
  const b = base(c); vers(CIB.a);
  let ecl = 0, ray = .02, on = 0, te = [1, .9, .8];
  if (!apres && !titre) { ecl = Math.pow(doux(4.6, 7.4, T), 2.) * (1 - doux(7.35, 7.95, T)) * .9; }
  if (apres) { ecl = 14 * Math.exp(-tb * 1.5) + .30 * Math.exp(-tb * .40); ray = .04 + tb * .16; on = 3 * Math.exp(-tb * 1.9); te = V.mix([1, .52, .22], [1, .92, .86], Math.exp(-tb * .5)); if (mel > 0) { ecl += mel * (.10 + 2.6 * coeur * coeur); ray = .2; te = V.mix(te, V.mix(g.c0, [1, .85, .65], .6), mel); } }
  utiliser(P_FOND, { ...b, uCiel: Q.ciel, uDet: Q.det, uN3: Q.n3, uFeu: apres ? Math.exp(-tb * .17) * (1 - doux(9, 17, tb)) : 0, uTb2: Math.max(tb, 0), uPasF: reg.q === 3 ? 24 : 12, uC1: g.c1, uC2: g.c2, uCiel1: titre ? .22 : apres ? .10 * mel + .02 : .22 * (1 - doux(2, 6, T)), uEcl: ecl, uRay: ray, uOnde1: on, uT: T, uTeinte: te }); plein();
  const foc = titre ? 13 * recul() : V.len(c.pos);
  const E = (524176 / reg.n) * (titre ? .15 : apres ? melange(1.7, .40, mel) * (1 + 1.2 * coeur) : .15);
  dessinerGrains(P_GRAINS, { ...b, uNom: SIM.nom, uSim: SIM.a.tex[0], uN3: Q.n3, uT: T, uE: E, uFoc: foc, uOuv: titre ? .035 : apres ? .05 * (1 - mel * .75) : .03, uOnde: A.ondes, uC0: g.c0, uC1: g.c1, uC2: g.c2, uBras: g.bras, uTors: g.tors, uBarre: g.barre, uSens: g.sens, uTb: H.bang, uGal: Math.max(0, T - H.gal), uMel: apres ? borne((T - H.gal) / 11, 0, 1) : 0, uPart: 1 }, reg.n);
  if (mel > .2) { // gaz et poussières
    const f = doux(H.gal + 3.5, H.gal + 11, T) * reg.gaz * (1 - coeur * .6), G = { ...b, uDet: Q.det, uC0: g.c0, uC1: g.c1, uC2: g.c2, uBras: g.bras, uTors: g.tors, uSens: g.sens, uGal: T - H.gal, uForce: f, uE: 1 };
    gl.enable(gl.BLEND); gl.bindVertexArray(vaoVide); gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); utiliser(P_GAZ, { ...G, uGenre: 1 }); gl.drawArrays(gl.POINTS, 0, 1500);
    gl.blendFunc(gl.ONE, gl.ONE); utiliser(P_GAZ, { ...G, uGenre: 0 }); gl.drawArrays(gl.POINTS, 0, 2600); gl.disable(gl.BLEND);
  }
  R.halo = titre ? .16 : apres ? melange(.20, .15, mel) : .18; R.ca = titre ? 0 : .02 + (apres ? .10 * Math.exp(-tb * .8) : .05 * doux(4, 7.6, T));
  if (apres) { const f = Math.exp(-tb * 4.2) * 5; R.flash = [f, f * .93, f * .86]; }
  if (coeur > 0) { const f = Math.pow(doux(49.6, 51, T), 2.2) * 2.2; R.flash = [f, f * .9, f * .78]; }
  R.bandes = titre ? 0 : doux(.4, 2.2, T); return R;
}
function scTrou(t) {
  let c = camTrou(t); if (t < 73) c = autour(c, [0, 0, 0]); const l = V.len(c.pos); if (l < 1.12) c.pos = V.mul(c.pos, 1.12 / l);
  vers(CIB.a); utiliser(P_TROU, { ...base(c), uCiel: Q.ciel, uN3: Q.n3, uT: t - 40, uTemp: A.trou.temp, uTaille: A.trou.taille, uGr: A.trou.graine, uTrame: trame, uGain: 1, uPas: reg.pasTrou, uTeinte: V.mix(A.gal.c1, [1, 1, 1], .35) }); plein();
  const f = Math.exp(-(t - H.trou) * 1.7) * 2.2; return { ...F0, halo: .13, expo: 1.0, flash: [f, f * .9, f * .78], fondu: 1 - doux(76.4, 77.5, t), ca: .03 + .09 * doux(73, 77, t) };
}
function positionsLunes(t) { return A.planete.lunes.map((l) => { const z = A.axe, x = V.norm(V.cross(z, [0, .3, 1])), y = V.cross(z, x), a = l.a + t * .010 / l.d; const p = V.add(V.mul(x, Math.cos(a) * l.d), V.mul(y, Math.sin(a) * l.d)); return [...V.add(p, V.mul(z, l.i * l.d)), l.r]; }); }
function scPlanete(t) {
  let c = camPlanete(t); const p = A.planete, m = p.monde; if (t < 103) c = autour(c, [0, 0, 0]); { const l = V.len(c.pos); if (l < 1.03) c.pos = V.mul(c.pos, 1.03 / l); }
  const lu = positionsLunes(t), blanc = doux(104.6, 107.6, t); vers(CIB.a);
  utiliser(P_PLANETE, { ...base(c), ...uniformesMonde(), uCiel: Q.ciel, uDet: Q.det, uCarte: Q.carte, uN3: Q.n3, uT: t, uTrame: trame, uPhi: A.phi + (t - 82) * .008, uNuit: 1, uBlanc: blanc, uCBl: V.mix(V.mul(m.soleil, .60), V.mul(lumiereSol(23.6 * rad), .75), doux(105.6, 108, t)), uGain: 1, uHR: .0105, uMie: .012, uSoleil: A.sol, uCSol: m.soleil, uAxe: A.axe, uAnn: [p.rInt, p.rExt, p.gAnneau, p.anneaux ? 1 : 0], uCAnn: p.cAnneau, uLune: [...lu.flat(), ...Array(16 - lu.length * 4).fill(0)], uCLune: [...p.lunes.map((l) => l.c).flat(), ...Array(12 - lu.length * 3).fill(0)], uNbL: lu.length }); plein();
  // le soleil est-il visible ? (reflets d'objectif)
  const q = [V.dot(A.sol, c.r), V.dot(A.sol, c.u), V.dot(A.sol, c.f)]; const b = V.dot(c.pos, A.sol), dm = Math.sqrt(Math.max(0, V.dot(c.pos, c.pos) - b * b)); const vis = (b < 0 ? doux(.992, 1.03, dm) : 1) * (q[2] > .05 ? 1 : 0) * (1 - blanc);
  return { ...F0, halo: .11, expo: courbe(t, [[78, 1.7], [84, 1.25], [90, .86], [108, .78]])[0], fondu: doux(77.7, 80.2, t), vis, astre: [q[0] / (q[2] * c.tf * aspect()) * .5 + .5, q[1] / (q[2] * c.tf) * .5 + .5], sol: m.soleil, ca: .02 };
}
function cielDuSol(sol) { vers(Q.lut || (Q.lut = cible(256, 128, '16', { rep: 'x' }))); utiliser(P_CIELSOL, { uTau: A.planete.monde.tau, uAbs: A.planete.monde.abs, uHR: KH, uMie: .010, uSoleil: sol, uCSol: A.planete.monde.soleil, uAlt: .00025 }); plein(); return Q.lut.t; }
// c : caméra ; e, az : hauteur et direction du soleil
function dessinerPays(c, t, e, az, o = {}) {
  const p = A.planete, T = A.trajet, sol = [Math.cos(e) * Math.cos(az), Math.sin(e), Math.cos(e) * Math.sin(az)], lut = cielDuSol(sol);
  const nu = 1 - doux(-12 * rad, -1.5 * rad, e), jour = doux(-7 * rad, 4 * rad, e);
  // L'anneau traverse le ciel devant le trajet
  const eq = T.th + .42, la = .46, axe = [-Math.cos(eq) * Math.cos(la), Math.sin(la), -Math.sin(eq) * Math.cos(la)];
  const al = T.th + .47, el = .50, lune = [Math.cos(el) * Math.cos(al), Math.sin(el), Math.cos(el) * Math.sin(al)], L = p.lunes[0];
  // La Voie lactée passe derrière l'endroit où s'écrira le prénom
  const vF = [Math.cos(.30) * T.f[0], Math.sin(.30), Math.cos(.30) * T.f[2]], vB = V.norm(V.add(V.mul(T.d, .84), [0, .54, 0])), vN = V.norm(V.cross(vF, vB)), vC = V.cross(vN, vF), a1 = Q.axeG, c1 = tourner(V.norm(V.cross(a1, [.3, 1, .2])), a1, (t - 155) * .0012), b1 = V.cross(a1, c1), MC = [];
  for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) MC.push(c1[j] * vF[k] + a1[j] * vN[k] + b1[j] * vC[k]);
  vers(CIB.a);
  utiliser(P_PAYS, { uMC: MC, ...base(c), ...uniformesMonde(), uRelief: Q.relief, uDet: Q.det, uN3: Q.n3, uCiel: Q.ciel, uCielSol: lut, uL: TERRE.L, uMax: TERRE.max, uT: t, uNuit: nu, uJour: jour, uTrame: trame, uCouv: o.couv ?? .30, uGain: 1, uSoleil: sol, uLSol: lumiereSol(e).map((x) => x * 1.12), uLNu: lumiereSol(e + 2.6 * rad), uLune1: lune, uCLune1: L.c, uRLune: .028 + L.r * .26, uLumL: V.mul([.010, .014, .024], 1 + (p.anneaux ? .5 : 0)), uNeige: A.neige, uPasM: reg.pasM, uPasN: reg.pasN, uFaible: o.faible || 0, uVoile: [o.voile || 0, o.clair ?? 1.6], uAxe: axe, uAnn: [p.rInt, p.rExt, p.gAnneau, p.anneaux ? 1 : 0], uCAnn: p.cAnneau }); plein();
  const q = [V.dot(sol, c.r), V.dot(sol, c.u), V.dot(sol, c.f)]; let vis = q[2] > .05 && e > -.01 ? doux(-.008, .02, e) : 0;
  if (vis > 0) { for (let d = .2; d < 22; d *= 1.18) { const h = c.pos[1] + sol[1] * d - hauteur(c.pos[0] + sol[0] * d, c.pos[2] + sol[2] * d); vis *= borne(.5 + h / (d * .018), 0, 1); if (vis < .01) break; } }
  return { ...F0, halo: .10, expo: courbe(e / rad, [[-18, 3.6], [-9, 3.0], [-3, 1.7], [2, 1.35], [10, 1.05], [25, .85], [60, .74]])[0], vis: vis * .55 * (1 - (o.voile || 0)), astre: [q[0] / (q[2] * c.tf * aspect()) * .5 + .5, q[1] / (q[2] * c.tf) * .5 + .5], sol: lumiereSol(e), ca: .015 };
}
function scPays(t) {
  const c = surPlace(camPays(t)), T = A.trajet, e = heurePays(t);
  const R = dessinerPays(c, t, e, T.th + courbe(t, [[108, 1.45], [117, 1.25], [127, .62], [135, .02], [140, -.14], [174, -.10]])[0], { faible: doux(150, 158, t), voile: 1 - doux(108.6, 113.4, t), couv: courbe(t, [[108, .36], [120, .27], [140, .20], [148, .10], [153, -.05], [156, -.6]])[0] });
  if (t > H.nuit - 1.5) finalEtoiles(t, c, 1);
  return R;
}
function finalEtoiles(t, c, force) {
  const T = A.trajet, fin = surTrajet(1), D = 6.5, tf = Math.tan(25 * rad), W = Math.min(2 * D * tf * aspect() * .62, 8.6), ech = Math.min(W / SIM.large, 1.02 / SIM.haut), hl = horaireLettres(A.nLettres);
  const ce = V.add([fin[0], .1, fin[2]], V.mul(T.f, D)); ce[1] += Math.tan(9.6 * rad) * D - .55 * ech;
  vers(CIB.b); utiliser(P_POSE, { uI: CIB.a.t }); plein();
  const u = { ...base(c), uNom: SIM.nom, uSim: SIM.a.tex[0], uN3: Q.n3, uI: CIB.a.t, uTaille: [CIB.w, CIB.h], uT: t - H.nuit, uE: .16 * force * (524176 / reg.n), uFoc: D, uOuv: 0, uCe: ce, uDr: T.d, uAv: T.f, uEch: ech, uTd: hl.t0 - H.nuit, uDuree: hl.duree, uNbL: A.nLettres, uC1: A.gal.c1, uC2: A.gal.c2 };
  dessinerGrains(P_FINAL, { ...u, uMir: .38 }, reg.n); dessinerGrains(P_FINAL, { ...u, uMir: 0 }, reg.n);
  [CIB.a, CIB.b] = [CIB.b, CIB.a];
}
let trame = 0;
function dessiner(t, mode) { // mode : 'titre' | 'film' | 'vol'
  trame = (trame + 1) % 64; let R;
  if (mode === 'titre') R = scGrains(0, true);
  else if (mode === 'vol') R = dessinerVol();
  else if (t < H.trou) R = scGrains(t, false);
  else if (t < H.plan) R = scTrou(t);
  else if (t < H.pays) R = scPlanete(t);
  else R = scPays(t);
  const h = halo(CIB.a); vers(null);
  utiliser(P_FIN, { uI: CIB.a.t, uB: h.t, uHalo: R.halo, uExpo: R.expo, uFondu: R.fondu, uBandes: TELEPHONE ? 0 : R.bandes, uGrain: R.grain, uT: t % 61, uAsp: aspect(), uVis: R.vis, uCA: R.ca, uFlash: R.flash, uSol: R.sol, uAstre: R.astre }); plein();
}

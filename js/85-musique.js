// ─────────────────────────────────────────────────────────────
// Musique : tout est synthétisé. Une mesure = 3 s (80 à la noire).
// Le thème est joué par les lettres du prénom.
// ─────────────────────────────────────────────────────────────
const MES = 3, BT = .75;
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
class Musique {
  constructor(ctx) {
    this.c = ctx; const c = ctx;
    this.sortie = c.createGain(); this.sortie.gain.value = .9;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 9; lim.ratio.value = 7; lim.attack.value = .004; lim.release.value = .22;
    this.sec = c.createGain(); this.rev = c.createGain(); this.echo = c.createGain();
    const conv = c.createConvolver(); conv.buffer = this.salle(5.2); const rg = c.createGain(); rg.gain.value = .62; this.rev.connect(conv); conv.connect(rg); rg.connect(lim);
    const d1 = c.createDelay(2), d2 = c.createDelay(2), f = c.createBiquadFilter(), fb = c.createGain(), pg = c.createStereoPanner(), pd = c.createStereoPanner(); d1.delayTime.value = BT * .75; d2.delayTime.value = BT * .75; f.type = 'lowpass'; f.frequency.value = 2600; fb.gain.value = .46; pg.pan.value = -.7; pd.pan.value = .7;
    this.echo.connect(d1); d1.connect(pg); d1.connect(d2); d2.connect(pd); d2.connect(f); f.connect(fb); fb.connect(d1); for (const p of [pg, pd]) { p.connect(lim); const s = c.createGain(); s.gain.value = .3; p.connect(s); s.connect(this.rev); }
    this.sec.connect(lim); lim.connect(this.sortie); this.sortie.connect(c.destination);
    this.bruit = c.createBuffer(1, c.sampleRate * 3, c.sampleRate); const b = this.bruit.getChannelData(0); for (let i = 0; i < b.length; i++) b[i] = Math.random() * 2 - 1;
    this.voix = new Set(); this.restes = [];
  }
  salle(dur) { const c = this.c, n = Math.floor(dur * c.sampleRate), b = c.createBuffer(2, n, c.sampleRate); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let l = 0; for (let i = 0; i < n; i++) { const t = i / n, a = .02 + .78 * Math.pow(1 - t, 2.2); l += ((Math.random() * 2 - 1) - l) * a; d[i] = l * Math.pow(1 - t, 3.4) * Math.min(1, i / 900); } } return b; }
  suivre(n, fin) { this.voix.add(n); n.onended = () => { this.voix.delete(n); n.disconnect(); }; n.stop(fin); }
  silence(quand = 0, d = .12) { const g = this.sortie.gain, t = this.c.currentTime + quand; g.cancelScheduledValues(t); g.setTargetAtTime(0, t, d / 3); const v = [...this.voix]; this.voix.clear(); setTimeout(() => v.forEach((x) => { try { x.stop(); } catch {} }), (quand + d) * 1000 + 60); }
  reprendre(vol = .9) { const t = this.c.currentTime; this.sortie.gain.cancelScheduledValues(t); this.sortie.gain.setTargetAtTime(vol, t + .02, .05); }
  sortieDe(n, { sec = 1, rev = 0, echo = 0, pan = 0 }) { this.restes.push([this.c.currentTime, n]); let x = n; if (pan) { x = this.c.createStereoPanner(); x.pan.value = pan; n.connect(x); } if (sec) { const g = this.c.createGain(); g.gain.value = sec; x.connect(g); g.connect(this.sec); } if (rev) { const g = this.c.createGain(); g.gain.value = rev; x.connect(g); g.connect(this.rev); } if (echo) { const g = this.c.createGain(); g.gain.value = echo; x.connect(g); g.connect(this.echo); } }
  // nappe de cordes : scies désaccordées filtrées
  nappe(notes, t, d, { v = .1, bas = 300, haut = 1400, att = 1.2, rel = 1.8, rev = .7, sec = .5 } = {}) {
    const c = this.c, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.Q.value = .5; f.frequency.setValueAtTime(bas, t); f.frequency.linearRampToValueAtTime(haut, t + d * .55); f.frequency.linearRampToValueAtTime(bas * 1.2, t + d + rel);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + Math.max(att, d - .1)); g.gain.linearRampToValueAtTime(0, t + d + rel); f.connect(g); this.sortieDe(g, { sec, rev });
    notes.forEach((n, i) => [-7, 0, 8].forEach((ct, k) => { const o = c.createOscillator(), p = c.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = ct + (i % 2 ? 2 : -2); p.pan.value = (k - 1) * .75; const a = c.createGain(); a.gain.value = 1 / Math.sqrt(notes.length * 3); o.connect(a); a.connect(p); p.connect(f); o.start(t); this.suivre(o, t + d + rel + .05); }));
  }
  // chœur : scies passées dans des formants de voyelle « a »
  choeur(notes, t, d, { v = .1, att = 1.4, rel = 2.4, rev = .9 } = {}) {
    const c = this.c, g = c.createGain(), en = c.createGain(); en.gain.value = 1; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.setValueAtTime(v, t + Math.max(att, d)); g.gain.linearRampToValueAtTime(0, t + d + rel);
    for (const [fr, q, a] of [[620, 7, 1], [1080, 9, .55], [2500, 11, .16], [3300, 12, .07]]) { const f = c.createBiquadFilter(), k = c.createGain(); f.type = 'bandpass'; f.frequency.value = fr; f.Q.value = q; k.gain.value = a * 2.6; en.connect(f); f.connect(k); k.connect(g); } this.sortieDe(g, { sec: .25, rev });
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 4.7; lg.gain.value = 9; lfo.connect(lg); lfo.start(t); this.suivre(lfo, t + d + rel + .05);
    notes.forEach((n) => [-9, 6].forEach((ct) => { const o = c.createOscillator(), a = c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = ct; lg.connect(o.detune); a.gain.value = .5 / Math.sqrt(notes.length); o.connect(a); a.connect(en); o.start(t); this.suivre(o, t + d + rel + .05); }));
  }
  // piano feutré
  piano(n, t, v = .3, { rev = .55, echo = 0, pan = 0, d = 3.6 } = {}) {
    const c = this.c, g = c.createGain(); g.gain.value = v; this.sortieDe(g, { sec: .8, rev, echo, pan }); const f = hz(n);
    [[1, 1, 1], [2.003, .42, .62], [3.01, .16, .42], [4.03, .085, .3], [5.06, .035, .2], [.5, .10, .8]].forEach(([h, a, k]) => { if (f * h > 9000) return; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f * h; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .006); e.gain.exponentialRampToValueAtTime(a * .35, t + .28 * k + .05); e.gain.exponentialRampToValueAtTime(.0004, t + d * k + .2); o.connect(e); e.connect(g); o.start(t); this.suivre(o, t + d * k + .25); });
    const b = c.createBufferSource(), bf = c.createBiquadFilter(), bg = c.createGain(); b.buffer = this.bruit; bf.type = 'lowpass'; bf.frequency.value = 900; bg.gain.setValueAtTime(.10, t); bg.gain.exponentialRampToValueAtTime(.0005, t + .05); b.connect(bf); bf.connect(bg); bg.connect(g); b.start(t, Math.random() * 2); this.suivre(b, t + .06);
  }
  // cloche de verre
  cloche(n, t, v = .1, pan = 0, d = 3.5) { const c = this.c, g = c.createGain(); g.gain.value = v; this.sortieDe(g, { sec: .35, rev: .8, echo: .35, pan }); [[1, 1, 1], [2.76, .5, .5], [5.4, .22, .28], [8.9, .08, .15]].forEach(([h, a, k]) => { const f = hz(n) * h; if (f > 12000) return; const o = c.createOscillator(), e = c.createGain(); o.frequency.value = f; e.gain.setValueAtTime(a, t); e.gain.exponentialRampToValueAtTime(.0004, t + d * k); o.connect(e); e.connect(g); o.start(t); this.suivre(o, t + d * k + .02); }); }
  // note pincée d'arpège
  pince(n, t, v = .1, { f0 = 2600, d = .5, pan = 0, echo = .35 } = {}) { const c = this.c, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.value = hz(n); o2.frequency.value = hz(n); o2.detune.value = 6; f.type = 'lowpass'; f.Q.value = 3; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(260, t + d * .7); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(f); o2.connect(f); f.connect(g); this.sortieDe(g, { sec: .55, rev: .3, echo, pan }); for (const x of [o, o2]) { x.start(t); this.suivre(x, t + d + .02); } }
  basse(n, t, d, v = .3) { const c = this.c, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 320; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .05); g.gain.setValueAtTime(v, t + d * .7); g.gain.linearRampToValueAtTime(0, t + d); f.connect(g); this.sortieDe(g, { sec: 1 }); [['sine', 1, 1], ['triangle', 1, .5], ['sawtooth', 2, .10]].forEach(([ty, h, a]) => { const o = c.createOscillator(), k = c.createGain(); o.type = ty; o.frequency.value = hz(n) * h; k.gain.value = a; o.connect(k); k.connect(f); o.start(t); this.suivre(o, t + d + .02); }); }
  // cuivres / cor pour le grand thème
  cor(n, t, d, v = .14) { const c = this.c, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 1; f.frequency.setValueAtTime(400, t); f.frequency.linearRampToValueAtTime(1900, t + .16); f.frequency.linearRampToValueAtTime(900, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .09); g.gain.setValueAtTime(v * .85, t + d * .75); g.gain.linearRampToValueAtTime(0, t + d + .25); f.connect(g); this.sortieDe(g, { sec: .6, rev: .6, echo: .12 }); [-5, 4].forEach((ct) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = ct; const k = c.createGain(); k.gain.value = .5; o.connect(k); k.connect(f); o.start(t); this.suivre(o, t + d + .3); }); }
  tambour(t, v = .5, f0 = 105, d = .55) { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * .42, t + d * .6); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); this.sortieDe(g, { sec: 1, rev: .35 }); o.start(t); this.suivre(o, t + d + .02); this.souffle(t, .09, v * .35, 700, 250, 'lowpass', .3); }
  souffle(t, d, v, f0, f1, type = 'bandpass', rev = .5, att = .004, q = .8) { const c = this.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = this.bruit; b.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(.0004, t + d); b.connect(f); f.connect(g); this.sortieDe(g, { sec: .7, rev }); b.start(t, Math.random()); this.suivre(b, t + d + .02); }
  montee(t, d, v, f0 = 200, f1 = 5000) { const c = this.c, b = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); b.buffer = this.bruit; b.loop = true; f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + d * .985); g.gain.linearRampToValueAtTime(0, t + d); b.connect(f); f.connect(g); this.sortieDe(g, { sec: .6, rev: .35 }); b.start(t); this.suivre(b, t + d + .02); }
  glisse(t, d, n0, n1, v, type = 'sine') { const c = this.c, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(hz(n0), t); o.frequency.exponentialRampToValueAtTime(hz(n1), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.6, d * .3)); g.gain.setValueAtTime(v, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); this.sortieDe(g, { sec: .8, rev: .3 }); o.start(t); this.suivre(o, t + d + .02); }
  bang(t, n) { this.tambour(t, 1.0, 130, 2.6); this.glisse(t, 4.5, n, n - 17, .62); this.souffle(t, 5.5, .60, 7000, 120, 'lowpass', .8); this.souffle(t, 1.2, .35, 2400, 300, 'bandpass', .6); }

  // ── composition ──
  charger(A) { this.m = A.musique; this.L = A.nLettres || this.m.theme.length; this.R = hasard(A.cle + '|jeu'); }
  deg(d, oct = 0) { const g = this.m.mode.g, k = Math.floor(d / 7); return this.m.tonique + g[((d % 7) + 7) % 7] + 12 * (k + oct); }
  accord(r, riche = false) { return [r, r + 2, r + 4, ...(riche ? [r + 6] : [])]; }
  serre(ds, bas) { return ds.map((d) => { let n = this.deg(d); while (n < bas) n += 12; while (n >= bas + 12) n -= 12; return n; }).sort((a, b) => a - b); }
  // Joue la mesure b (0..57) à partir de l'instant t du contexte
  mesure(b, t) {
    // débranche les notes éteintes depuis longtemps : le processeur souffle
    const vieux = this.c.currentTime - 16; while (this.restes.length && this.restes[0][0] < vieux) this.restes.shift()[1].disconnect();
    const m = this.m, th = m.theme, sec = b * MES, su = m.suite, T = (n) => this.deg(n), pick = (k) => th[((k % th.length) + th.length) % th.length];
    const R = hasard(m.tonique + '|' + b + '|' + m.grain); const k = b >= 26 ? b - 26 : b - 3, r = su[((Math.floor(k / 2) % su.length) + su.length) % su.length], r1 = su[((k % su.length) + su.length) % su.length];
    if (b < 3) { // effondrement
      if (b === 0) { this.nappe([T(0) - 12, T(4) - 12], t, 6.6, { v: .13, bas: 160, haut: 620, att: 2.2, rel: 1.1 }); th.slice(0, 8).forEach((d, i) => this.piano(T(d) + 12, t + .4 + i * BT, .20, { echo: .3 })); }
      if (b === 1) { this.montee(t, 5.0, .34, 120, 5200); this.glisse(t, 4.9, T(0) - 12, T(0) + 12, .10, 'triangle'); for (let i = 0; i < 9; i++) this.tambour(t + 4.9 * (1 - Math.pow(1 - i / 9, 1.6)), .10 + i * .045, 80, .3); }
      return;
    }
    if (b < 9) { // Big Bang, toile cosmique
      if (b === 3) { this.bang(t, T(0)); this.nappe([T(0) - 12, T(4) - 12, T(0), T(4), T(7), T(11)], t, 5.4, { v: .30, bas: 3800, haut: 900, att: .02, rel: 4 }); this.choeur([T(0), T(4), T(7), T(9)], t + .2, 5, { v: .20, att: .8 }); }
      if (b > 3) for (let i = 0; i < 7; i++) this.cloche(T(R.choix([0, 2, 4, 7, 9, 11, 14])) + 24, t + R() * MES, R.entre(.015, .05), R.entre(-.9, .9), 3);
      if (b >= 5 && (b - 5) % 2 === 0) { const a = this.accord(r, true); this.nappe(this.serre(a, 55), t, 6, { v: .15, haut: 1100, att: 2, rel: 2 }); this.basse(T(r) - 12, t, 5.8, .16); }
      if (b === 6 || b === 7) th.slice((b - 6) * 4, (b - 6) * 4 + 4).forEach((d, i) => this.piano(T(d) + 12, t + i * BT, .24, { echo: .4 }));
      return;
    }
    if (b < 17) { // galaxie : l'arpège s'installe
      const f = (b - 9) / 8, a = this.accord(r1, true);
      this.nappe(this.serre(a, 55), t, MES, { v: .12 + .07 * f, bas: 350, haut: 900 + 1500 * f, att: .7, rel: 1.2 }); this.basse(T(r1) - 12, t, MES * .96, .20 + .08 * f);
      const p = m.arp; for (let i = 0; i < 16; i++) { const d = r1 + p[i % p.length]; this.pince(T(d) + 12, t + i * BT / 4, (.030 + .040 * f) * (i % 4 === 0 ? 1.3 : 1), { f0: 900 + 2600 * f, d: .34, pan: Math.sin(i * 1.7) * .6 }); }
      if (b >= 11) for (let i = 0; i < 4; i++) this.piano(T(pick((b - 11) * 4 + i)) + 12, t + i * BT, .20 + .05 * f, { echo: .25 });
      if (b >= 13) { this.tambour(t, .38, 92); this.tambour(t + BT * 2.5, .22, 92); this.choeur(this.serre(this.accord(r1), 62), t, MES, { v: .06 + .05 * f, att: .8, rel: 1.2 }); }
      if (b === 15) this.montee(t, 6, .26, 180, 6000); return;
    }
    if (b < 26) { // trou noir : grave, immobile, menaçant
      if (b === 17) { this.tambour(t, .9, 95, 2.2); this.souffle(t, 4, .3, 1800, 90, 'lowpass', .8); }
      const q = b - 17; if (q % 2 === 0 && b < 25) { const o = T(0) - 24; this.nappe([o + 12, o + 19, o + 24, ...(q >= 4 ? [o + 25] : [])], t, 6, { v: .15, bas: 110, haut: 360 + q * 60, att: 2, rel: 2 }); this.glisse(t, 6.5, T(0) - 12 + .1, T(0) - 12 - .5, .20); }
      if (b < 25) { this.tambour(t, .42, 64, .9); this.tambour(t + .42, .30, 58, .9); if (q >= 5) { this.tambour(t + 1.5, .30, 64, .8); this.tambour(t + 1.92, .24, 58, .8); } }
      if (q === 1 || q === 3 || q === 5) this.choeur([T(0), T(0) + 1 + (q === 5 ? 6 : 0), T(4)], t, 4.5, { v: .07 + q * .008, att: 2, rel: 2.5 });
      if (q % 2 === 1 && b < 25) th.slice(0, 3).forEach((d, i) => this.piano(T(d) - 12, t + i * BT * 1.333, .13, { rev: .9, echo: .5 }));
      if (b === 23) { this.montee(t, 7.2, .42, 90, 3800); this.glisse(t, 7.4, T(0) - 12, T(0) + 19, .13, 'sawtooth'); } return;
    }
    if (b < 36) { // planète : lever de soleil
      const f = b - 26; if (b === 26) this.choeur([T(0), T(4)], t + .4, 5.2, { v: .07, att: 2.5, rel: 1.6 });
      if (b === 28) { this.souffle(t, 4, .16, 9000, 500, 'bandpass', .9, .5); this.tambour(t, .55, 80, 1.8); }
      if (b >= 28) { const a = this.accord(r1, true), v = b < 30 ? .17 : .15; this.nappe([...this.serre(a, 52), ...this.serre(a, 67).slice(1, 3)], t, MES, { v, bas: 500, haut: 2300, att: .6, rel: 1.3 }); this.choeur(this.serre(this.accord(r1), 64), t, MES, { v: .10, att: .7, rel: 1.4 }); this.basse(T(r1) - 12, t, MES * .96, .24); }
      if (b >= 29) for (let i = 0; i < 4; i++) this.piano(T(pick((b - 29) * 4 + i)) + 12, t + i * BT, .26, { echo: .3 });
      if (b >= 30) { const p = m.arp; for (let i = 0; i < 8; i++) this.cloche(T(r1 + p[i % p.length]) + 24, t + i * BT / 2, .022, Math.sin(i * 2.1) * .8, 1.6); }
      if (b === 34) this.montee(t, 6, .34, 160, 6500); return;
    }
    if (b < 48) { // le pays : grand thème
      const f = b - 36, a = this.accord(r1), fin = b >= 45, plein = b < 45; if (b === 36) { this.bang(t, T(0)); }
      this.nappe([...this.serre(a, 50), ...this.serre(a, 62)], t, MES, { v: plein ? .21 : .15, bas: 600, haut: plein ? 3000 : 1300, att: .25, rel: 1 }); this.basse(T(r1) - 12, t, MES * .97, plein ? .30 : .2);
      if (b >= 37 && plein) { const p = m.arp; for (let i = 0; i < 16; i++) this.pince(T(r1 + p[i % p.length]) + 12, t + i * BT / 4, .055 * (i % 4 ? 1 : 1.4), { f0: 3400, d: .28, pan: Math.sin(i * 1.7) * .6, echo: .25 }); }
      if (b >= 38 && plein) { [[0, .62], [1.5, .34], [2, .46], [3, .40], [3.5, .28]].forEach(([x, v]) => this.tambour(t + x * BT, v, x % 2 ? 128 : 96)); if (f % 4 === 1) for (let i = 0; i < 6; i++) this.tambour(t + BT * (3 + i / 6), .12 + i * .05, 150, .25); for (let i = 0; i < 8; i++) this.souffle(t + i * BT / 2, .07, i % 2 ? .055 : .028, 8000, 6500, 'highpass', .15); }
      if (b >= 38 && plein) { for (let i = 0; i < 4; i++) { const n = T(pick((b - 38) * 4 + i)); this.cor(n + 12, t + i * BT, BT * .92, .13); if (b >= 41) this.cor(n + 24, t + i * BT, BT * .92, .055); } }
      if (b >= 40) this.choeur(this.serre(a, 64), t, MES, { v: plein ? .13 : .09, att: .5, rel: 1.4 });
      if (b === 45) { this.souffle(t, 5, .22, 6000, 200, 'lowpass', .9); this.tambour(t, .7, 90, 2); }
      if (fin) for (let i = 0; i < 4; i += 2) this.piano(T(pick((b - 45) * 2 + i / 2)) + 12, t + i * BT, .24, { echo: .35 }); return;
    }
    // ── la nuit : chaque lettre s'allume avec sa note ──
    const hl = horaireLettres(this.L); for (let i = 0; i < th.length; i++) { const x = hl.t0 + i * hl.pas; if (x >= sec - .001 && x < sec + MES - .001) { this.piano(T(th[i]) + 12, t + x - sec, .40, { rev: .8, echo: .45, d: 5 }); this.cloche(T(th[i]) + 24, t + x - sec + .01, .06, 0, 4); this.souffle(t + x - sec, 1.6, .035, 7000, 2500, 'bandpass', .9, .02); } }
    const finLettres = hl.t0 + hl.duree;
    if (b < 58) { const q = b - 48; if (q % 2 === 0) { const a = this.accord(su[(q / 2) % su.length], true); const pleine = sec >= finLettres - .5; this.nappe(this.serre(a, 55), t, 6, { v: pleine ? .15 : .085, bas: 260, haut: pleine ? 1500 : 700, att: 1.6, rel: 2 }); this.basse(T(a[0]) - 12, t, 5.8, pleine ? .2 : .12); if (pleine) this.choeur(this.serre(this.accord(a[0]), 64), t, 6, { v: .11, att: 1.4, rel: 2 }); }
      if (Math.abs(sec - Math.ceil(finLettres / MES) * MES) < .1) { this.tambour(t, .5, 80, 2.4); this.souffle(t, 5, .14, 8000, 400, 'bandpass', .95, .3); }
      return; }
    // après le film : une boucle calme, sans fin
    const q = b - 58; if (q % 2 === 0) { const a = this.accord(su[(q / 2) % su.length], true); this.nappe(this.serre(a, 52), t, 6, { v: .10, bas: 240, haut: 800, att: 2, rel: 2.5 }); this.basse(T(a[0]) - 12, t, 5.8, .11); }
    if (q % 4 < 2) this.piano(T(pick(q * 2 + (R() * 3 | 0))) + 12, t + BT * (R() * 3 | 0), .15, { rev: .9, echo: .5 }); if (R() < .6) this.cloche(T(R.choix([0, 2, 4, 7, 9])) + 24, t + R() * 2, .025, R.entre(-.8, .8));
  }
}

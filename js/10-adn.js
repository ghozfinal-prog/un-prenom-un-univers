// ─────────────────────────────────────────────────────────────
// ADN : un prénom → des nombres → un univers
// ─────────────────────────────────────────────────────────────
function graine(texte) { // cyrb128
  let a = 1779033703, b = 3144134277, c = 1013904242, d = 2773480762;
  for (let i = 0; i < texte.length; i++) {
    const k = texte.charCodeAt(i);
    a = b ^ Math.imul(a ^ k, 597399067); b = c ^ Math.imul(b ^ k, 2869860233);
    c = d ^ Math.imul(c ^ k, 951274213); d = a ^ Math.imul(d ^ k, 2716044179);
  }
  a = Math.imul(c ^ (a >>> 18), 597399067); b = Math.imul(d ^ (b >>> 22), 2869860233);
  c = Math.imul(a ^ (c >>> 17), 951274213); d = Math.imul(b ^ (d >>> 19), 2716044179);
  a ^= b ^ c ^ d; b ^= a; c ^= a; d ^= a;
  return [a >>> 0, b >>> 0, c >>> 0, d >>> 0];
}
function hasard(texte) { // sfc32
  let [a, b, c, d] = graine(texte);
  const f = () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0; a = b ^ (b >>> 9); b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11); c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) f();
  f.entre = (x, y) => x + (y - x) * f();
  f.choix = (l) => l[Math.floor(f() * l.length)];
  f.gauss = () => Math.sqrt(-2 * Math.log(1 - f())) * Math.cos(6.2831853 * f());
  return f;
}
const cle = (nom) => nom.trim().replace(/\s+/g, ' ').normalize('NFC').toLocaleUpperCase('fr');

// Mondes possibles. tau = épaisseur optique du ciel (rouge, vert, bleu).
const MONDES = [
  { id: 'vert', tau: [.046, .108, .265], abs: [0.004,0.018,0], plante: [.055, .115, .028], plante2: [.16, .17, .05], roche: [.19, .165, .145], roche2: [.32, .28, .24], sable: [.50, .42, .30], neige: [.85, .9, .97], eau: [.006, .045, .06], soleil: [1, .95, .88] },
  { id: 'roux', tau: [.05, .115, .235], abs: [0,0.02,0.01], plante: [.24, .055, .02], plante2: [.36, .17, .04], roche: [.16, .145, .14], roche2: [.30, .26, .235], sable: [.46, .38, .29], neige: [.9, .9, .94], eau: [.004, .05, .065], soleil: [1, .93, .84] },
  { id: 'violet', tau: [.075, .095, .25], abs: [0,0.075,0], plante: [.15, .045, .21], plante2: [.32, .13, .30], roche: [.17, .15, .19], roche2: [.31, .27, .33], sable: [.52, .43, .45], neige: [.93, .88, .98], eau: [.016, .035, .085], soleil: [1, .95, .92] },
  { id: 'glace', tau: [.035, .11, .25], abs: [0.008,0.015,0], plante: [.16, .22, .23], plante2: [.40, .50, .53], roche: [.13, .155, .18], roche2: [.25, .29, .33], sable: [.52, .57, .60], neige: [.90, .96, 1.0], eau: [.004, .065, .085], soleil: [1, .97, .95] },
  { id: 'dore', tau: [.055, .115, .20], abs: [0,0.02,0.05], plante: [.34, .20, .065], plante2: [.50, .32, .12], roche: [.29, .155, .085], roche2: [.47, .28, .16], sable: [.62, .45, .26], neige: [.96, .90, .82], eau: [.004, .085, .085], soleil: [1, .92, .8] },
  { id: 'jade', tau: [.045, .15, .22], abs: [0.004,0,0.01], plante: [.018, .145, .105], plante2: [.09, .28, .19], roche: [.085, .09, .10], roche2: [.19, .20, .21], sable: [.24, .25, .25], neige: [.86, .97, .94], eau: [.003, .055, .055], soleil: [1, .96, .86] },
  { id: 'basalte', tau: [.042, .10, .28], abs: [0.004,0.018,0], plante: [.26, .185, .035], plante2: [.42, .31, .08], roche: [.060, .058, .062], roche2: [.15, .14, .145], sable: [.10, .098, .10], neige: [.88, .92, .98], eau: [.004, .035, .065], soleil: [1, .94, .86] },
  { id: 'rose', tau: [.06, .100, .22], abs: [0,0.05,0], plante: [.36, .085, .14], plante2: [.55, .24, .29], roche: [.23, .20, .20], roche2: [.40, .35, .345], sable: [.60, .51, .47], neige: [.97, .93, .95], eau: [.006, .055, .075], soleil: [1, .94, .88] },
];
const teinte = (h, s, l) => { // HSL → RVB linéaire
  const f = (n) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); };
  return [f(0), f(8), f(4)].map((x) => Math.pow(x, 2.2));
};
const MODES = [
  { nom: 'mineur', g: [0, 2, 3, 5, 7, 8, 10], suites: [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 6], [0, 2, 5, 6]] },
  { nom: 'dorien', g: [0, 2, 3, 5, 7, 9, 10], suites: [[0, 3, 6, 0], [0, 2, 3, 6], [0, 6, 3, 4]] },
  { nom: 'majeur', g: [0, 2, 4, 5, 7, 9, 11], suites: [[0, 4, 5, 3], [0, 5, 3, 4], [0, 2, 3, 4], [3, 0, 4, 5]] },
  { nom: 'lydien', g: [0, 2, 4, 6, 7, 9, 11], suites: [[0, 1, 5, 4], [0, 4, 1, 5], [0, 2, 1, 4]] },
];

function adn(nom) {
  const k = cle(nom) || 'X';
  const G = hasard(k + '|galaxie'), T = hasard(k + '|trou'), P = hasard(k + '|planete'), M = hasard(k + '|musique'), N = hasard(k + '|nom');
  const s = graine(k);
  const lettres = [...nom.trim().replace(/\s+/g, ' ')];
  const base = MONDES[Math.floor(P() * MONDES.length)];
  const varie = (c, q = .16) => { const j = 1 + P.entre(-q, q); return c.map((x) => x * j * (1 + P.entre(-q, q) * .5)); };
  const monde = { ...base };
  for (const q of ['plante', 'plante2', 'roche', 'roche2', 'sable', 'eau']) monde[q] = varie(base[q]);
  monde.tau = base.tau.map((x) => x * (1 + P.entre(-.1, .1)));

  // Galaxie : deux teintes qui se répondent
  const h = G();
  const ecart = G.choix([.08, .14, .42, .5, .58]);
  const gal = {
    bras: G.choix([2, 2, 3, 4, 5]), tors: G.entre(2.1, 3.9), barre: G() < .35 ? G.entre(.4, .8) : 0,
    sens: G() < .5 ? -1 : 1, incl: G.entre(-.22, .22),
    c1: teinte(h, .85, .62), c2: teinte((h + ecart) % 1, .9, .6), c0: teinte((.07 + G.entre(-.03, .05) + 1) % 1, .75, .66),
  };
  const trou = {
    temp: T.choix([2500, 3000, 3600, 4400, 8200]) * T.entre(.92, 1.08), incl: T.entre(.10, .19) * (T() < .5 ? 1 : 1), roulis: T.entre(-.35, .35),
    graine: T() * 50, taille: T.entre(9.5, 12.5),
  };
  const anneaux = P() < .72;
  const nbLunes = anneaux ? 1 + Math.floor(P() * 2) : 2 + Math.floor(P() * 2);
  const planete = {
    monde, anneaux, nbLunes, mer: P.entre(.42, .62), relief: P.entre(.85, 1.2),
    incl: P.entre(.28, .55) * (P() < .5 ? -1 : 1), cAnneau: teinte(P(), P.entre(.12, .4), P.entre(.6, .75)),
    rInt: P.entre(1.38, 1.55), rExt: P.entre(2.15, 2.6), gAnneau: P() * 10,
    lunes: Array.from({ length: nbLunes }, (_, i) => ({ r: P.entre(.05, .13), d: 3 + i * 1.3 + P() * .6, a: P() * 6.28, i: P.entre(-.25, .25), c: V.mix([.5, .48, .46], teinte(P(), .35, .55), .35) })),
  };
  // Nom de la planète, tiré du prénom
  const latin = /^[\p{Script=Latin}\s'’.-]+$/u.test(k);
  let np = lettres.join('').split(/[\s-]/)[0];
  if (latin) {
    np = np.toLocaleLowerCase('fr').replace(/[^\p{L}]/gu, '').slice(0, 7);
    const fin = N.choix(['ra', 'ria', 'lis', 'ron', 'dor', 'nia', 'thys', 'ryon', 'lune', 'vara', 'séa', 'mir']);
    np = /[aeiouyàâéèêëîïôöùûü]$/.test(np) ? np + fin : np + N.choix(['a', 'é', 'i', 'o']) + fin;
    np = np.charAt(0).toLocaleUpperCase('fr') + np.slice(1);
  }
  const mode = M.choix(MODES);
  // Chaque lettre devient un degré de la gamme : c'est le thème.
  const degre = (c) => { const x = c.toLocaleUpperCase('fr').normalize('NFD').charCodeAt(0); return ((x * 5) % 13 + 13) % 13 % 9; };
  const musique = {
    tonique: 45 + Math.floor(M() * 9), mode, suite: M.choix(mode.suites),
    theme: lettres.filter((c) => /\S/.test(c)).map(degre), grain: M(), arp: M.choix([[0, 2, 4, 7, 4, 2], [0, 4, 2, 7], [0, 2, 4, 6, 7, 6, 4, 2], [0, 4, 7, 9, 7, 4]]),
  };
  const decal = Array.from({ length: 4 }, () => P() * 512 - 256);
  return { nom: lettres.join(''), cle: k, s, num: s[0] * 1048576 + (s[1] >>> 12), lettres, gal, trou, planete, np, musique, degre, decal, graineI: s[2] >>> 1 };
}

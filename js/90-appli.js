// ─────────────────────────────────────────────────────────────
// Appli : écran titre, horloge, commandes, vol libre
// ─────────────────────────────────────────────────────────────
let mode = 'charge', T0 = 0, pause = false, ac = null, mus = null, muet = false, prochaine = 0, dernier = 0, temps = 0, blocage = null;
const doigt = { x: 0, y: 0, dans: false, force: 0 };

// ── qualité : la taille de l'image s'ajuste à la carte graphique ──
const qual = { ech: .75, min: .34, max: 1, moy: 16, n: 0, depuis: 0, plafond: 1, essai: 0 };
function reglerPuissance() {
  const q = NIVEAU; reg.n = NP.cote * NP.cote;
  if (q === 3) { reg.pasTrou = 260; reg.pasM = 190; reg.pasN = 34; qual.ech = 1; }
  if (q === 2) { reg.pasTrou = 170; reg.pasM = 120; reg.pasN = 18; qual.ech = .5; }
  if (q === 1) { reg.pasTrou = 140; reg.pasM = 96; reg.pasN = 12; qual.ech = .5; }
  reg.q = q;
}
function taille() {
  const d = Math.min(window.devicePixelRatio || 1, 2); let w = Math.max(2, Math.round(canvas.clientWidth * d)), h = Math.max(2, Math.round(canvas.clientHeight * d));
  const lim = 2300000, k = Math.min(1, Math.sqrt(lim / (w * h))); w = Math.round(w * k); h = Math.round(h * k);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  const e = Math.round(qual.ech * 16) / 16; preparerCibles(w * e, h * e);
}
const souffler = (d = 1300) => { qual.grace = performance.now() + d; }; // laisse passer les à-coups d'un changement de scène
function ajuster(ms, t) {
  if (document.hidden || blocage !== null) return;
  if (t < (qual.grace || 0)) { qual.moy = 14; qual.n = 0; return; }
  if (ms > 90 && qual.moy < 40 && (qual.sauts = (qual.sauts || 0) + 1) < 5) return; // un à-coup isolé ne compte pas
  qual.moy += (ms - qual.moy) * .08; qual.n++; if (ms < 60) qual.sauts = 0;
  if (t - qual.essai > 12000) qual.plafond = 1;
  if (qual.n < 20) return; const age = t - qual.depuis;
  if (qual.moy > 22 && qual.ech > qual.min) { if (t - qual.essai < 5000) { qual.plafond = Math.max(qual.min, qual.ech - .06); qual.essai = t; } qual.ech = Math.max(qual.min, qual.ech * Math.max(qual.moy > 45 ? .55 : .72, Math.sqrt(16.6 / qual.moy) * 1.03)); qual.depuis = t; qual.n = 0; qual.moy = 15; }
  else if (qual.ech < Math.min(qual.max, qual.plafond) && ((qual.moy < 11 && age > 900) || (qual.moy < 17.6 && age > 3500))) { qual.ech = Math.min(qual.max, qual.plafond, qual.ech + (qual.moy < 11 ? .14 : .0626)); qual.depuis = qual.essai = t; qual.n = 0; }
}

// ── son ──
function lancerSon() { if (ac) { ac.resume(); return; } try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }); mus = new Musique(ac); } catch { ac = null; } }
const horloge = () => (ac && ac.state === 'running' ? ac.currentTime : performance.now() / 1000);
let base0 = 0, surAudio = false; // instant de l'horloge où le film vaut 0
function caler(t) { surAudio = !!(ac && ac.state === 'running'); base0 = horloge() - t; if (mus) { mus.silence(0, .15); mus = new Musique(ac); mus.sortie.gain.value = 0; mus.reprendre(muet ? 0 : .9); mus.charger(A); } prochaine = Math.ceil((t - .02) / MES); }
function programmer(t) { if (!mus || !surAudio || pause) return; while (prochaine * MES < t + 1.2) { const q = base0 + prochaine * MES; if (q > ac.currentTime - .05) mus.mesure(prochaine, Math.max(q, ac.currentTime + .01)); prochaine++; } }

// ── écran titre ──
const champ = $('prenom'); let texteVu = null;
function majTexte() { const v = champ.value; if (v === texteVu) return; const plus = texteVu !== null && v.length > texteVu.length; texteVu = v; $('go').disabled = !v.trim(); if (!document.fonts.check('500 80px Jost', v)) document.fonts.load('500 80px Jost', v).then(() => { if (texteVu === v && mode === 'titre') { texteVu = null; majTexte(); } }, () => {}); if (v.trim()) A.gal = adn(v).gal;
  const l = Math.min(11.5, 2 * 13 * recul() * Math.tan(22.5 * rad) * aspect() * .82); poserTexte(SIM.nom, ciblesTexte(v, { larg: l }));
  if (plus && v.trim()) { lancerSon(); if (mus && ac.state !== 'closed') { const a = adn(v), c = [...v.trim()].pop(); mus.charger(Object.assign(a, { nLettres: 1 })); if (/\S/.test(c)) { const n = mus.deg(a.degre(c)) + 12; mus.piano(n, ac.currentTime + .02, .3, { echo: .4, rev: .7 }); mus.cloche(n + 12, ac.currentTime + .03, .03); } } } }
function ecran(nom) { document.body.dataset.ecran = nom; }
function versTitre() { mode = 'titre'; ecran('titre'); if (mus) mus.silence(0, .5); mus = ac ? new Musique(ac) : null; if (mus && muet) mus.sortie.gain.value = 0; vue.x = vue.y = 0; vue.zoom = 1; SIM.neuf = true; texteVu = null; majTexte(); dire(''); setTimeout(() => champ.focus({ preventScroll: true }), 60); champ.select(); }
async function creer() {
  const v = champ.value.trim(); if (!v) { champ.focus(); return; } lancerSon(); champ.blur(); memoire.ecrire('univers-prenom', v); poserAdresse(v); garderEcran();
  mode = 'prepare'; const pret = programmes.every(estPret); ecran(pret ? 'film' : 'charge'); if (!pret) { await attendreProgrammes(programmes); if (mode !== 'prepare') return; }
  // Laisse le navigateur afficher avant les calculs lourds
  requestAnimationFrame(() => requestAnimationFrame(() => { try { programmes.forEach(finir); fabriquer(v); aller(0); } catch (e) { echouer(e); } }));
}
function echouer(e) { console.error(e); mode = 'erreur'; ecran('erreur'); $('detail').textContent = String(e.message || e).slice(0, 300); }
async function attendreProgrammes(l) { for (;;) { const n = l.filter(estPret).length; $('jauge').style.transform = `scaleX(${n / l.length})`; if (n === l.length) return; await new Promise((r) => setTimeout(r, 40)); } }
function fabriquer(v) {
  const a = adn(v); cuireUnivers(a); let m = 0; for (const h of TERRE.h) m = Math.max(m, h); TERRE.max = m + .06; const tri = Float32Array.from(TERRE.h).sort(); preparerFilm(a); A.neige = borne(tri[Math.floor(tri.length * (a.planete.monde.id === 'glace' ? .62 : a.planete.monde.id === 'dore' ? .985 : .90))], .55, 2.2);
  poserTexte(SIM.nom, ciblesTexte(v, { larg: Math.min(11.5, 2 * 13 * recul() * Math.tan(22.5 * rad) * aspect() * .82) })); carteFin();
}
function aller(t) { souffler(); mode = 'film'; ecran(t >= H.fin - 2.5 ? 'fin' : 'film'); pause = false; $('pause').setAttribute('aria-label', L.pause); document.body.classList.remove('pause'); vue.x = vue.y = vue.vx = vue.vy = 0; vue.zoom = 1; caler(t); temps = t; finVue = t >= H.fin - 2.5; }
let finVue = false, chapVu = -1;
function dire(s) { const c = $('legende'); if (c.dataset.t === s) return; c.dataset.t = s; if (s) { c.textContent = s; c.classList.add('vu'); } else c.classList.remove('vu'); }

function carteFin() {
  const p = A.planete, f = L.fiche, l = [[f.num, nombre(A.num)], [f.gal, f.bras(A.gal.bras)], [f.pla, A.np], [f.ann, p.anneaux ? f.oui : f.non], [p.nbLunes > 1 ? f.lunes : f.lune, String(p.nbLunes)], [f.mus, `${L.notes[A.musique.tonique % 12]} ${L.modes[A.musique.mode.nom]}`]];
  $('f-nom').textContent = A.nom; const dl = $('f-liste'); dl.textContent = ''; for (const [a, b] of l) { const d = document.createElement('div'), x = document.createElement('dt'), y = document.createElement('dd'); x.textContent = a; y.textContent = b; d.append(x, y); dl.append(d); }
  $('voler').textContent = L.voler(A.np);
}

// ── vol libre ──
const vol = { p: [0, 1, 0], cap: 0, tang: 0, roulis: 0, v: .22, e: 12 * rad, az: 0, cible: null, depart: 0 };
const touches = new Set();
function decoller() { souffler(); const T = A.trajet, p = surTrajet(.30), q = surTrajet(.33); vol.p = [p[0], Math.max(p[1] + .35, .8), p[2]]; vol.cap = Math.atan2(q[2] - p[2], q[0] - p[0]); vol.tang = -.08; vol.roulis = 0; vol.v = .22; vol.e = 13 * rad; vol.az = vol.cap - .55; vol.depart = temps; mode = 'vol'; ecran('vol'); dire(''); vue.x = vue.y = 0; pause = false; if (mus) { base0 = horloge() - 111; prochaine = 37; } if (doigt.force === undefined) doigt.force = 0; }
function dessinerVol() { const c = camera(vol.p, V.add(vol.p, [Math.cos(vol.cap), Math.tan(vol.tang), Math.sin(vol.cap)]), 60, vol.roulis); return { ...dessinerPays(c, temps, vol.e, vol.az, { couv: .22 }), bandes: 0 }; }
function avancerVol(dt) {
  let dx = 0, dy = 0; if (doigt.dans) { dx = doigt.x; dy = doigt.y; const m = .10; dx = Math.sign(dx) * Math.max(0, Math.abs(dx) - m); dy = Math.sign(dy) * Math.max(0, Math.abs(dy) - m); }
  if (touches.has('ArrowLeft') || touches.has('KeyA') || touches.has('KeyQ')) dx = -.8; if (touches.has('ArrowRight') || touches.has('KeyD')) dx = .8; if (touches.has('ArrowUp') || touches.has('KeyW') || touches.has('KeyZ')) dy = .7; if (touches.has('ArrowDown') || touches.has('KeyS')) dy = -.7;
  vol.roulis += (dx * .62 - vol.roulis) * Math.min(1, dt * 2.2); vol.cap += vol.roulis * 1.05 * dt; vol.tang += (dy * .62 - vol.tang) * Math.min(1, dt * 1.7);
  const vite = touches.has('Space') || doigt.appui ? .95 : .26; vol.v += (vite - vol.v) * Math.min(1, dt * 1.4); if (touches.has('KeyE')) vol.e = Math.min(1.3, vol.e + dt * .22); if (touches.has('KeyC')) vol.e = Math.max(-20 * rad, vol.e - dt * .22);
  const c = Math.cos(vol.tang); vol.p = V.add(vol.p, [Math.cos(vol.cap) * c * vol.v * dt, Math.sin(vol.tang) * vol.v * dt, Math.sin(vol.cap) * c * vol.v * dt]);
  let sol = 0; for (const d of [0, .06, .16, .3]) for (const l of [-.05, 0, .05]) sol = Math.max(sol, hauteur(vol.p[0] + Math.cos(vol.cap) * d - Math.sin(vol.cap) * l, vol.p[2] + Math.sin(vol.cap) * d + Math.cos(vol.cap) * l) - d * .10); const mini = Math.max(0, sol) + .055; if (vol.p[1] < mini) vol.p[1] += (mini - vol.p[1]) * Math.min(1, dt * 7); vol.p[1] = Math.min(vol.p[1], 7.5);
}

// ── commandes ──
const doigts = new Map(); let ecart = 0, tape = null, glisse = false;
document.body.classList.toggle('tel', TELEPHONE);
const geste = () => { if (!TELEPHONE) montrer(); }; // sur téléphone, seul un toucher bref affiche la commande
function pincer() { const [a, b] = [...doigts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ecart) { const k = d / ecart; if (mode === 'vol') vol.e = borne(vol.e + Math.log(k) * .9, -20 * rad, 1.3); else vue.zoom = borne(vue.zoom / k, .45, 2.2); } ecart = d; }
const inter = (e) => e.target.closest('button,input,dialog,a,.carte');
addEventListener('pointermove', (e) => {
  if (doigts.has(e.pointerId)) { doigts.set(e.pointerId, [e.clientX, e.clientY]); if (doigts.size === 2) { pincer(); return; } }
  const r = canvas.getBoundingClientRect(); const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = 1 - ((e.clientY - r.top) / r.height) * 2; doigt.dans = true;
  if (vue.tenu) { const k = 3.0 / r.height; vue.vx = (e.clientX - vue.lx) * k; vue.vy = (e.clientY - vue.ly) * k; vue.x += vue.vx; vue.y += vue.vy; vue.lx = e.clientX; vue.ly = e.clientY; vue.bouge = true; }
  doigt.force = Math.min(1, (doigt.force || 0) + Math.hypot(x - doigt.x, y - doigt.y) * 5); doigt.x = x; doigt.y = y; geste();
});
canvas.addEventListener('pointerdown', (e) => { geste(); tape = TELEPHONE && !doigts.size ? { x: e.clientX, y: e.clientY, t: e.timeStamp } : null; if (e.pointerType === 'touch') { doigts.set(e.pointerId, [e.clientX, e.clientY]); ecart = 0; if (doigts.size > 1) { vue.tenu = false; return; } } if (mode === 'vol') { doigt.appui = e.pointerType !== 'touch'; doigt.dans = true; } else if (mode !== 'titre') { vue.tenu = true; vue.bouge = false; vue.lx = e.clientX; vue.ly = e.clientY; } try { canvas.setPointerCapture(e.pointerId); } catch {} if (mode === 'titre') { doigt.force = 2.4; champ.focus({ preventScroll: true }); } });
const lacher = (e) => { if (tape && e.type === 'pointerup' && mode === 'film' && e.timeStamp - tape.t < 400 && Math.hypot(e.clientX - tape.x, e.clientY - tape.y) < 12) { if (document.body.classList.contains('actif')) document.body.classList.remove('actif'); else montrer(); } tape = null; doigts.delete(e.pointerId); ecart = 0; vue.tenu = false; doigt.appui = false; if (e.pointerType === 'touch') doigt.dans = false; };
addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher); document.addEventListener('mouseleave', () => { doigt.dans = false; });
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (mode === 'vol') vol.e = borne(vol.e - e.deltaY * .00035, -20 * rad, 1.3); else vue.zoom = borne(vue.zoom * Math.exp(e.deltaY * .0007), .45, 2.2); }, { passive: false });
let dernierGeste = 0; function montrer() { dernierGeste = performance.now(); document.body.classList.add('actif'); }
function basculerPause() { if (mode !== 'film' && mode !== 'vol') return; pause = !pause; document.body.classList.toggle('pause', pause); $('pause').setAttribute('aria-label', pause ? L.reprendre : L.pause); if (pause) { if (ac) ac.suspend(); } else { const t = temps; (ac ? ac.resume() : Promise.resolve()).then(() => { if (!surAudio || mode === 'vol') base0 = horloge() - (mode === 'vol' ? prochaine * MES - .5 : t); }); } }
function basculerSon() { muet = !muet; if (mus) mus.sortie.gain.setTargetAtTime(muet ? 0 : .9, ac.currentTime, .05); document.body.classList.toggle('muet', muet); $('son').setAttribute('aria-label', muet ? L.remettre : L.couper); }
function pleinEcran() { const d = document; if (d.fullscreenElement) { d.exitFullscreen(); return; } d.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => { $('plein').hidden = true; }); }
$('forme').addEventListener('submit', (e) => { e.preventDefault(); if (mode === 'titre') creer(); });
champ.addEventListener('input', majTexte);
$('pause').onclick = basculerPause; $('son').onclick = basculerSon; $('plein').onclick = pleinEcran; $('autre').onclick = versTitre; $('autre2').onclick = versTitre; $('revoir').onclick = () => aller(0); $('voler').onclick = decoller; $('atterrir').onclick = () => { aller(H.fin); };
$('chapitres').append(...CHAPITRES.map((t) => { const b = document.createElement('button'); b.type = 'button'; b.onclick = () => aller(t); return b; }));
// Sur téléphone, la ligne de temps se touche et se glisse ; elle s'accroche au début des chapitres
const nomChap = (t) => { let i = 0; CHAPITRES.forEach((c, k) => { if (t >= c) i = k; }); return L.chapitres[i]; };
function montrerAvance(t) { $('avance').style.transform = `scaleX(${borne(t / H.fin, 0, 1)})`; if (!TELEPHONE) return; const n = nomChap(t); if ($('ou').textContent !== n) { $('ou').textContent = n; $('fil').setAttribute('aria-valuetext', n); } $('fil').setAttribute('aria-valuenow', Math.round(t)); }
if (TELEPHONE) {
  const f = $('fil'); f.tabIndex = 0; f.setAttribute('role', 'slider'); f.setAttribute('aria-valuemin', 0); f.setAttribute('aria-valuemax', H.fin); f.dataset.nom = 'avancement';
  $('rail').append(...CHAPITRES.slice(1).map((t) => { const i = document.createElement('i'); i.style.left = t / H.fin * 100 + '%'; return i; }));
  let visee = 0; const viser = (e) => { const r = $('rail').getBoundingClientRect(); visee = borne((e.clientX - r.left) / r.width, 0, 1) * H.fin; const c = CHAPITRES.find((c) => Math.abs(c - visee) < 3.5); if (c !== undefined) visee = c; montrerAvance(visee); montrer(); };
  f.addEventListener('pointerdown', (e) => { glisse = true; try { f.setPointerCapture(e.pointerId); } catch {} viser(e); }); f.addEventListener('pointermove', (e) => { if (glisse) viser(e); });
  f.addEventListener('pointerup', () => { if (glisse) { glisse = false; aller(visee); } }); f.addEventListener('pointercancel', () => { glisse = false; });
  $('barre').addEventListener('pointerdown', montrer);
}
addEventListener('keydown', (e) => {
  if (mode === 'titre' || e.ctrlKey || e.metaKey || e.altKey) return; touches.add(e.code); montrer();
  if (mode === 'vol') { if (e.code === 'Escape') aller(H.fin); if (/^(Arrow|Space)/.test(e.code) && !inter(e)) e.preventDefault(); return; }
  if (e.code === 'Space' && !e.target.closest('button')) { e.preventDefault(); basculerPause(); } if (e.code === 'KeyM') basculerSon(); if (e.code === 'KeyF') pleinEcran(); if (e.code === 'ArrowRight') aller(Math.min(H.fin, temps + 6)); if (e.code === 'ArrowLeft') aller(Math.max(0, temps - 6));
});
addEventListener('keyup', (e) => touches.delete(e.code)); addEventListener('blur', () => touches.clear());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'film' && !pause && !finVue) basculerPause(); else if (document.hidden && ac && mode !== 'titre') ac.suspend(); else if (!document.hidden && ac && !pause) ac.resume(); });

// ── clavier du téléphone : l'écran titre se resserre au-dessus ──
const vv = window.visualViewport; function placerClavier() { const k = vv && vv.scale < 1.02 ? Math.max(0, innerHeight - vv.height - vv.offsetTop) : 0; document.documentElement.style.setProperty('--clavier', (k > 80 ? k : 0) + 'px'); document.body.classList.toggle('saisie', k > 80); }
vv?.addEventListener('resize', placerClavier); vv?.addEventListener('scroll', placerClavier);

// ── langue, partage, installation ──
let recuNom = '';
function traduire() {
  L = TEXTES[langue]; document.documentElement.lang = langue; document.title = L.titre;
  document.querySelectorAll('[data-t]').forEach((e) => { e.textContent = L[e.dataset.t]; }); document.querySelectorAll('[data-nom]').forEach((e) => e.setAttribute('aria-label', L[e.dataset.nom]));
  if (recuNom) $('intro').textContent = L.recu(recuNom);
  $('aide').textContent = TELEPHONE || matchMedia('(pointer:coarse)').matches ? L.aideDoigt : L.aide; [...$('chapitres').children].forEach((b, k) => { b.textContent = L.chapitres[k]; });
}
$('langue').onclick = () => { langue = langue === 'fr' ? 'en' : 'fr'; memoire.ecrire('univers-langue', langue); traduire(); };
// Le prénom voyage après le # : il n'est jamais envoyé au serveur
function lireAdresse() { try { return decodeURIComponent(location.hash.slice(1)).replace(/\s+/g, ' ').trim().slice(0, 28); } catch { return ''; } }
const adresse = (v) => location.origin + location.pathname + '#' + encodeURIComponent(v);
function poserAdresse(v) { try { history.replaceState(null, '', '#' + encodeURIComponent(v)); } catch {} }
addEventListener('hashchange', () => { const v = lireAdresse(); if (v && v !== champ.value) { if (mode !== 'titre') versTitre(); champ.value = recuNom = v; majTexte(); traduire(); } });
$('partager').onclick = async () => {
  const url = adresse(A.nom), b = $('partager');
  if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: L.titre, text: L.message(A.nom), url }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); b.textContent = L.copie; setTimeout(() => { b.textContent = L.partager; }, 1800); } catch { prompt(L.partager, url); }
};
let invite = null; const installee = matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches || navigator.standalone === true;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invite = e; $('installer').hidden = false; });
addEventListener('appinstalled', () => { invite = null; $('installer').hidden = true; });
$('installer').onclick = async () => { if (!invite) return; invite.prompt(); await invite.userChoice; invite = null; $('installer').hidden = true; };
$('ios').hidden = installee || !(/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1));
$('plein').hidden = !document.fullscreenEnabled;
if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
// L'écran du téléphone reste allumé pendant le film
let veille = null; async function garderEcran() { try { veille = await navigator.wakeLock?.request('screen'); } catch {} }
document.addEventListener('visibilitychange', () => { if (!document.hidden && veille && mode !== 'titre') garderEcran(); });

// ── boucle ──
let avant = 0;
function image(ms) {
  requestAnimationFrame(image); if (mode === 'charge' || mode === 'prepare' || mode === 'erreur') { avant = ms; return; }
  const dt = Math.min(.1, (ms - avant) / 1000 || .016); ajuster(ms - avant, ms); avant = ms; pas(dt, ms);
}
function pas(dt, ms) {
  taille(); vue.px += ((doigt.dans ? doigt.x : 0) - vue.px) * Math.min(1, dt * 2.5); vue.py += ((doigt.dans ? doigt.y : 0) - vue.py) * Math.min(1, dt * 2.5);
  if (!vue.tenu) { vue.x += vue.vx; vue.y += vue.vy; const f = Math.exp(-dt * 3); vue.vx *= f; vue.vy *= f; if (mode === 'film' && !pause && !finVue) { const r = Math.exp(-dt * .55); vue.x *= r; vue.y *= r; vue.zoom += (1 - vue.zoom) * (1 - r); } }
  if (mode === 'titre') { const t = ms / 1000, k = 13 * recul() * Math.tan(22.5 * rad); doigt.force *= Math.exp(-dt * 2.2); avancerSim(dt, t, [doigt.x * k * aspect(), doigt.y * k, doigt.dans ? 30 * doigt.force : 0, 0]); dessiner(t, 'titre'); return; }
  if (blocage !== null) temps = blocage; else if (!pause) { if (mode === 'film') { if (!surAudio && ac && ac.state === 'running') { const t = temps; caler(t); } temps = horloge() - base0; programmer(temps); } else { temps += dt; programmer(horloge() - base0); } }
  if (mode === 'vol') { if (!pause) avancerVol(dt); dessiner(temps, 'vol'); }
  else { dessiner(temps, 'film'); let s = ''; for (const [a, b, x] of A.leg) if (temps >= a && temps < b) s = x; dire(s); if (temps > H.fin - 2.5 && !finVue) { finVue = true; ecran('fin'); }
    if (!glisse) montrerAvance(temps); let i = 0; CHAPITRES.forEach((t, k) => { if (temps >= t) i = k; }); if (i !== chapVu) { chapVu = i; [...$('chapitres').children].forEach((b, k) => { b.toggleAttribute('aria-current', k === i); if (k === i) $('chapitres').scrollTo({ left: b.offsetLeft - 60, behavior: 'smooth' }); }); } }
  if (ms - dernierGeste > 2600 && !pause) document.body.classList.remove('actif');
}

// ── démarrage ──
async function demarrer() {
  if (!COMPATIBLE) { mode = 'erreur'; ecran('erreur'); return; }
  reglerPuissance(); try { await Promise.race([Promise.all([document.fonts.load(`500 80px Jost`, 'Aé'), document.fonts.load(`400 20px Jost`, 'Aé'), document.fonts.load(`500 80px Jost`, lireAdresse() || memoire.lire('univers-prenom') || 'A')]), new Promise((r) => setTimeout(r, 2500))]); } catch {}
  // L'écran titre s'affiche dès que possible ; les scènes les plus lourdes finissent de se préparer pendant la saisie
  const lourds = [P_PAYS, P_PLANETE_CARTE, P_PLANETE, P_TROU, P_CIELSOL, P_RELIEF, P_EBAUCHE], titre = programmes.filter((P) => !lourds.includes(P)); await attendreProgrammes(titre);
  try { titre.forEach(finir); cuireCommuns(); preparerSim(); taille(); Q.ciel = null; const a = adn('titre'); const c = Q._ciel = cible(1024, 512, '16', { rep: 'x' }); vers(c); utiliser(P_CIEL, { uG: a.decal.slice(0, 3), uC1: a.gal.c1, uC2: a.gal.c2, uC0: a.gal.c0, uAxeG: [.3, .8, .5] }); plein(); Q.ciel = c.t; A = a; A.ondes = new Array(72).fill(0); }
  catch (e) { echouer(e); return; }
  const recu = lireAdresse(); champ.value = recu || memoire.lire('univers-prenom') || ''; if (recu) { recuNom = recu; traduire(); }
  versTitre(); souffler(1800); requestAnimationFrame(image);
}
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); mode = 'erreur'; ecran('erreur'); $('detail').textContent = L.perdu; });
traduire();
demarrer();

// Parcours complet, comme un vrai visiteur. Une situation par processus :
//   node outils/essai.mjs            toutes, l'une après l'autre
//   node outils/essai.mjs iphone     une seule : pc, android, iphone, paysage, horsligne
import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { ouvrir } from './navigateur.mjs'; import { servir } from './servir.mjs';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const UA_IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1', UA_AND = 'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
const tel = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 };
const CAS = {
  pc: { nav: 'brave', gpu: 'fort', viewport: { width: 1600, height: 900 }, locale: 'fr-FR' },
  android: { nav: 'chrome', gpu: 'faible', viewport: { width: 412, height: 860 }, userAgent: UA_AND, locale: 'fr-FR', ...tel },
  iphone: { nav: 'chrome', gpu: 'faible', viewport: { width: 375, height: 667 }, userAgent: UA_IOS, locale: 'en-US', q: '?sans32=1', ...tel }, // sans cible 32 bits, comme les iPhone prudents
  paysage: { nav: 'chrome', gpu: 'faible', viewport: { width: 780, height: 360 }, userAgent: UA_AND, locale: 'fr-FR', q: '?q=1', ...tel },
  horsligne: { nav: 'brave', gpu: 'fort', viewport: { width: 1000, height: 700 }, locale: 'fr-FR' },
};
const cas = process.argv[2];
if (!cas) { let mal = 0; for (const c of Object.keys(CAS)) mal += spawnSync(process.execPath, [fileURLToPath(import.meta.url), c], { stdio: 'inherit' }).status ? 1 : 0; console.log(mal ? `${mal} situation(s) en échec` : 'Tout passe.'); process.exit(mal ? 1 : 0); }

const { q = '', ...opt } = CAS[cas], W = opt.viewport.width, H = opt.viewport.height, BASE = '/un-prenom-un-univers/'; fs.rmSync('.cache/' + cas, { recursive: true, force: true }); fs.mkdirSync('captures', { recursive: true });
let { s, port } = await servir(0, BASE); const b = await ouvrir({ ...opt, profil: cas, permissions: ['clipboard-read', 'clipboard-write'] }), p = b.pages()[0] || await b.newPage(); p.setDefaultTimeout(12000);
const err = []; let echecs = 0; p.on('console', (m) => m.type() === 'error' && err.push(m.text().slice(0, 300))); p.on('pageerror', (e) => err.push('ERREUR ' + e.message)); setTimeout(() => { console.log(cas, 'TROP LONG', err.join('\n')); process.exit(1); }, 100000).unref();
const ok = (nom, v, detail = '') => { if (!v) echecs++; console.log(`${cas.padEnd(9)} ${v ? 'ok   ' : 'ÉCHEC'} ${nom}${detail !== '' ? ' : ' + detail : ''}`); };
const S = (n) => p.screenshot({ path: `captures/${cas}-${n}.png` }), url = `http://127.0.0.1:${port}${BASE}${q}`, attendre = (e) => p.waitForFunction((e) => document.body.dataset.ecran === e, e, { timeout: 40000 });
const etat = () => p.evaluate(() => ({ mode, t: +temps.toFixed(2), son: ac?.state, niveau: NIVEAU, grains: reg.n, ech: +qual.ech.toFixed(2) }));
const debord = () => p.evaluate(() => { const L = innerWidth, H = innerHeight, r = []; if (document.documentElement.scrollWidth > L) r.push('page trop large'); const id = { titre: '#titre', film: '#barre', fin: '#fin', vol: '#volhud' }[document.body.dataset.ecran]; const l = [...document.querySelectorAll(`${id} button, ${id} a, ${id} h1, ${id} h2, ${id} p, ${id} dt, ${id} dd, ${id} input`)].filter((e) => !e.closest('#chapitres') && e.getClientRects().length); for (const e of l) { const a = e.getBoundingClientRect(); if (a.left < -1 || a.right > L + 1 || a.top < -1 || a.bottom > H + 1) r.push((e.id || e.tagName) + ' sort de l’écran'); } for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const a = l[i].getBoundingClientRect(), b = l[j].getBoundingClientRect(); if (l[i].contains(l[j]) || l[j].contains(l[i])) continue; if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) r.push(`${l[i].id || l[i].tagName} couvre ${l[j].id || l[j].tagName}`); } return r; });
const place = async (n) => { const r = await debord(); ok('rien ne dépasse, ' + n, !r.length, r.join(', ')); };
const clic = async (sel) => (opt.hasTouch ? p.locator(sel).tap() : p.locator(sel).click());

await p.goto(url); await attendre('titre'); await p.waitForTimeout(500);
if (cas === 'horsligne') {
  await p.waitForFunction(() => navigator.serviceWorker.controller, null, { timeout: 15000 }); await p.fill('#prenom', 'Nova'); await clic('#go'); await p.waitForFunction(() => temps > 1, null, { timeout: 20000 });
  const m = await (await b.newCDPSession(p)).send('Page.getAppManifest'); ok('fiche d’appli lisible', !m.errors.length && m.url.endsWith('manifest.webmanifest'), m.errors.map((x) => x.message).join());
  const ins = await (await b.newCDPSession(p)).send('Page.getInstallabilityErrors'); ok('installable', !ins.installabilityErrors.filter((x) => x.errorId !== 'in-incognito').length, ins.installabilityErrors.map((x) => x.errorId).join());
  await new Promise((r) => { s.close(r); s.closeAllConnections(); }); err.length = 0; await p.goto(url + '#Zo%C3%A9'); await attendre('titre'); ok('s’ouvre serveur éteint', true); ok('prénom reçu par le lien', await p.inputValue('#prenom') === 'Zoé', await p.textContent('#intro'));
  await clic('#go'); await p.waitForFunction(() => mode === 'film' && temps > 1, null, { timeout: 20000 }); ok('film serveur éteint', true); ok('police gardée', await p.evaluate(() => document.fonts.check('500 20px Jost', 'Zoé')));
} else {
  const fr = opt.locale === 'fr-FR'; ok('langue', (await p.textContent('h1')) === (fr ? 'Un prénom, un univers' : 'One name, one universe')); await clic('#langue'); ok('changement de langue', (await p.textContent('h1')) === (fr ? 'One name, one universe' : 'Un prénom, un univers')); await clic('#langue');
  if (cas === 'iphone') ok('conseil d’installation iPhone', await p.isVisible('#ios')); await place('titre'); await S('1vide');
  await p.fill('#prenom', 'Yasmine'); await p.waitForTimeout(1500); await S('2titre');
  if (opt.isMobile && H > 500) { await p.evaluate(() => { document.documentElement.style.setProperty('--clavier', '290px'); document.body.classList.add('saisie'); }); await p.waitForTimeout(300); await S('2clavier'); await p.evaluate(() => { document.documentElement.style.setProperty('--clavier', '0px'); document.body.classList.remove('saisie'); }); }
  await clic('#go'); await p.waitForFunction(() => mode === 'film' && temps > 1.5, null, { timeout: 30000 }); ok('film lancé', (await etat()).son === 'running', JSON.stringify(await etat())); ok('adresse à partager', (await p.evaluate(() => location.hash)) === '#Yasmine');
  const t = {}; for (const [n, x] of [['3bang', 13], ['4galaxie', 41], ['5trou', 62], ['6planete', 88], ['7pays', 120], ['8nuit', 160]]) { await p.evaluate((x) => aller(x), x); await p.waitForTimeout(1500); t[n] = (await etat()).ech; await S(n); } ok('scènes affichées', true, JSON.stringify(t));
  if (opt.hasTouch) { const c = await b.newCDPSession(p), T = (type, l) => c.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y], id) => ({ x, y, id })) }); await p.evaluate(() => aller(40)); await T('touchStart', [[W * .3, H * .4]]); for (let i = 1; i < 8; i++) await T('touchMove', [[W * (.3 + i * .05), H * .4]]); await T('touchEnd', []); ok('un doigt tourne l’image', Math.abs(await p.evaluate(() => vue.x)) > .1);
    await T('touchStart', [[W * .4, H * .4], [W * .6, H * .4]]); for (let i = 1; i < 8; i++) await T('touchMove', [[W * (.4 - i * .03), H * .4], [W * (.6 + i * .03), H * .4]]); const z = await p.evaluate(() => vue.zoom); await T('touchEnd', []); ok('deux doigts rapprochent', z < .9, z.toFixed(2)); }
  await p.evaluate(() => { montrer(); }); await p.waitForTimeout(450); await S('9barre'); await place('film');
  await p.evaluate(() => aller(171)); await attendre('fin'); await p.waitForTimeout(1500); await S('a-fin'); await place('fin');
  await p.evaluate(() => { navigator.share = undefined; Object.defineProperty(navigator, 'share', { value: undefined }); }); await clic('#partager'); await p.waitForTimeout(250); const lien = await p.evaluate(() => navigator.clipboard.readText().catch((e) => String(e))); ok('lien copié', lien.endsWith(BASE + '#Yasmine'), lien.replace(/^.*(?=\/un-)/, '…'));
  await clic('#voler'); await p.waitForTimeout(2500); ok('vol libre', (await etat()).mode === 'vol', JSON.stringify(await etat())); await S('b-vol'); await place('vol'); await clic('#atterrir'); await p.waitForTimeout(700); await clic('#autre2'); await attendre('titre'); ok('retour au titre', true);
}
ok('aucune erreur', !err.length, err.slice(0, 5).join(' | ')); await b.close(); s.close(); process.exit(echecs ? 1 : 0);

// Fabrique l'icône, l'aperçu du lien et les captures avec le moteur lui-même.
import fs from 'node:fs'; import { ouvrir } from './navigateur.mjs'; import { servir } from './servir.mjs';
const { s, port } = await servir(); const b = await ouvrir({ nav: 'chrome', profil: 'images', gpu: 'fort', viewport: { width: 1024, height: 1024 }, serviceWorkers: 'block' }); const p = await b.newPage(); p.setDefaultTimeout(15000); setTimeout(() => { console.log('trop long'); process.exit(1); }, 80000).unref();
p.on('pageerror', (e) => console.log('ERREUR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log(m.text().slice(0, 300)));
await p.goto(`http://127.0.0.1:${port}/?q=3`); await p.waitForFunction(() => document.body.dataset.ecran === 'titre', null, { timeout: 30000 });
const atelier = await b.newPage(); await p.bringToFront(); // onglet vide : la règle CSP du site interdit les images injectées
const vue3 = async (w, h, nom, t, zoom, f, clip) => { await p.setViewportSize({ width: w, height: h }); await p.evaluate(([nom, t, zoom]) => { if (A.nom !== nom) { champ.value = nom; fabriquer(nom); } mode = 'film'; ecran('film'); for (let i = 0; i < 3; i++) { blocage = t; qual.ech = 1; vue.zoom = zoom; pas(.016, performance.now()); } document.body.dataset.ecran = 'film'; document.body.className = ''; $('legende').style.display = 'none'; }, [nom, t, zoom]); await p.waitForTimeout(150); return p.screenshot({ ...(f ? { path: f } : {}), ...(clip ? { clip } : {}), type: f?.endsWith('.jpg') ? 'jpeg' : 'png', ...(f?.endsWith('.jpg') ? { quality: 84 } : {}) }); };
const reduire = async (buf, n, f, rond = 0) => { const d = await atelier.evaluate(async ([b64, n, rond]) => { const i = new Image(); i.src = 'data:image/png;base64,' + b64; await i.decode(); const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'); if (rond) { x.beginPath(); x.roundRect(0, 0, n, n, n * rond); x.clip(); } x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, n, n); return c.toDataURL('image/png').split(',')[1]; }, [buf.toString('base64'), n, rond]); fs.writeFileSync(f, Buffer.from(d, 'base64')); };
fs.mkdirSync('icones', { recursive: true });
// L'icône : un trou noir. On cadre plus haut que large pour couper les bandes de cinéma.
const trou = await vue3(1024, 1440, 'Univers', 64, 1.12, null, { x: 0, y: 208, width: 1024, height: 1024 });
await reduire(trou, 192, 'icones/icone-192.png', .22); await reduire(trou, 512, 'icones/icone-512.png', .22); await reduire(trou, 180, 'icones/icone-180.png');
await reduire(await vue3(1024, 1440, 'Univers', 64, 1.5, null, { x: 0, y: 208, width: 1024, height: 1024 }), 512, 'icones/icone-masque-512.png');
await vue3(1200, 880, 'Univers', 64, 1.35, 'icones/apercu.jpg', { x: 0, y: 125, width: 1200, height: 630 });
await vue3(1280, 720, 'Lina', 42, 1, 'icones/capture-large.jpg'); await vue3(720, 1280, 'Lina', 120, 1, 'icones/capture-haute.jpg');
await b.close(); s.close();

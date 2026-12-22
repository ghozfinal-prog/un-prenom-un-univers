// Assemble le site dans site/ : aucun outil externe, juste Node.
//   ADRESSE  adresse publique du site (pour l'aperçu du lien dans les messageries)
//   DEPOT    adresse du code source (pour le lien « Code source »)
import fs from 'node:fs'; import path from 'node:path'; import vm from 'node:vm'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
process.chdir(path.join(path.dirname(fileURLToPath(import.meta.url)), '..'));
const propre = (u) => { if (!u) return ''; const x = new URL(u); if (x.protocol !== 'https:') throw new Error('Il faut une adresse en https : ' + u); return x.href.replace(/["<>]/g, encodeURIComponent); };
const adresse = propre(process.env.ADRESSE).replace(/\/*$/, (s, i) => (i ? '/' : '')), depot = propre(process.env.DEPOT);
const lire = (f) => fs.readFileSync(f, 'utf8').replace(/\r\n/g, '\n'), empreinte = (x) => createHash('sha256').update(x).digest('hex').slice(0, 10);

const js = fs.readdirSync('js').filter((f) => f.endsWith('.js')).sort().map((f) => lire('js/' + f)).join('\n'); new vm.Script(js, { filename: 'univers.js' }); // arrête tout si le code est cassé
const vjs = empreinte(js), csp = "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'";
const page = lire('page.html')
  .replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n<meta http-equiv="Content-Security-Policy" content="${csp}">`)
  .replace('<!--ADRESSE-->', () => (adresse ? `<meta property="og:url" content="${adresse}">\n<meta property="og:image" content="${adresse}icones/apercu.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<link rel="canonical" href="${adresse}">\n` : ''))
  .replace('<!--CODE-->', () => (depot ? `<a id="code" href="${depot}" target="_blank" rel="noopener" data-t="code">Code source</a>` : ''))
  .replace('<!--SCRIPTS-->', () => `<script src="univers.js?v=${vjs}"></script>`);

fs.rmSync('site', { recursive: true, force: true }); fs.mkdirSync('site', { recursive: true });
fs.writeFileSync('site/index.html', page); fs.writeFileSync('site/univers.js', js); fs.writeFileSync('site/.nojekyll', '');
for (const d of ['icones', 'polices']) fs.cpSync(d, 'site/' + d, { recursive: true });
fs.copyFileSync('manifest.webmanifest', 'site/manifest.webmanifest');
const liste = ['./', 'univers.js?v=' + vjs, 'manifest.webmanifest', ...fs.readdirSync('polices').filter((f) => f.endsWith('.woff2')).map((f) => 'polices/' + f), 'icones/icone-192.png'];
const version = empreinte(page + js + lire('manifest.webmanifest') + lire('sw.js') + fs.readdirSync('polices').concat(fs.readdirSync('icones')).join());
fs.writeFileSync('site/sw.js', lire('sw.js').replace("'__VERSION__'", () => `'${version}'`).replace('[/*__FICHIERS__*/]', () => JSON.stringify(liste)));
console.log(`site/ prêt, version ${version}, code ${(js.length / 1024).toFixed(0)} Ko${adresse ? ', pour ' + adresse : ''}`);

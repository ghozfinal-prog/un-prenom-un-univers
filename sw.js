// Hors connexion : la page passe par le réseau d'abord, le reste par la copie gardée.
// La version et la liste des fichiers sont écrites par outils/construire.mjs.
const VERSION = '__VERSION__', FICHIERS = [/*__FICHIERS__*/], COPIE = 'univers-' + VERSION;
addEventListener('install', (e) => e.waitUntil(caches.open(COPIE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('univers-') && k !== COPIE).map((k) => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', (e) => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') { e.respondWith(reseauDAbord(r)); return; }
  e.respondWith(caches.match(r).then((c) => c || fetch(r)));
});
async function reseauDAbord(r) {
  const garde = await caches.match('./');
  try {
    const rep = await (garde ? Promise.race([fetch(r), new Promise((_, non) => setTimeout(() => non(new Error('réseau trop lent')), 4000))]) : fetch(r));
    return rep.ok || !garde ? rep : garde;
  } catch (err) { if (garde) return garde; throw err; }
}

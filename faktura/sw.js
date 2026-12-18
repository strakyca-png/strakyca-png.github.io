/* Offline vrstva.
 *
 * Při prvním otevření si uloží všechny soubory aplikace do telefonu.
 * Od té chvíle se stránka otevírá z telefonu a signál nepotřebuje.
 *
 * Při každé nové verzi aplikace je nutné zvýšit VERZE — tím se stará
 * uložená kopie zahodí a stáhne se nová.
 */
const VERZE = 'faktura-v2.2.0';

const SOUBORY = [
  './',
  'index.html',
  'app.css',
  'dialog.js',
  'penize.js',
  'ulozeni.js',
  'cislovani.js',
  'faktura.js',
  'doklad.js',
  'ares.js',
  'hlas.js',
  'polozky.js',
  'zakaznici.js',
  'archiv.js',
  'nastaveni.js',
  'app.js',
  'manifest.webmanifest',
  'icon-192.png',
  'icon-512.png'
];

self.addEventListener('install', function (udalost) {
  udalost.waitUntil(
    caches.open(VERZE)
      .then(function (uloziste) { return uloziste.addAll(SOUBORY); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (udalost) {
  udalost.waitUntil(
    caches.keys().then(function (klice) {
      return Promise.all(klice.map(function (k) {
        return k === VERZE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (udalost) {
  const pozadavek = udalost.request;
  if (pozadavek.method !== 'GET') return;

  const adresa = new URL(pozadavek.url);

  // ARES se nikdy neukládá — odpověď musí být vždy čerstvá.
  if (adresa.hostname.endsWith('ares.gov.cz')) return;

  // Cizí domény neřešíme.
  if (adresa.origin !== self.location.origin) return;

  udalost.respondWith(
    caches.match(pozadavek).then(function (ulozena) {
      if (ulozena) {
        // Na pozadí zkusíme stáhnout novější verzi pro příště.
        fetch(pozadavek).then(function (odpoved) {
          if (odpoved && odpoved.ok) {
            caches.open(VERZE).then(function (u) { u.put(pozadavek, odpoved); });
          }
        }).catch(function () { /* offline, nevadí */ });
        return ulozena;
      }
      return fetch(pozadavek).catch(function () {
        // Bez signálu a bez uložené kopie umíme vrátit aspoň úvodní stránku.
        return caches.match('index.html');
      });
    })
  );
});

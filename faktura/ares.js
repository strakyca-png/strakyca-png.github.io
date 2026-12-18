/* ARES — jediné místo v aplikaci, které sahá na internet.
 *
 * Spustí se pouze na klepnutí uživatele. Selhání ARESu nesmí nikdy
 * shodit rozepsanou fakturu — vždy zbývá ruční vyplnění.
 */
(function (App) {
  'use strict';

  const URL_ARES = 'https://ares.gov.cz/ekonomicke-subjekty-v-be/rest/ekonomicke-subjekty/';
  const TIMEOUT_MS = 10000;

  /** Poskládá adresu z odpovědi ARESu do řádků. */
  function adresa(sidlo) {
    if (!sidlo) return '';
    const text = sidlo.textovaAdresa || [
      [sidlo.nazevUlice, sidlo.cisloDomovni].filter(Boolean).join(' '),
      [sidlo.psc, sidlo.nazevObce].filter(Boolean).join(' ')
    ].filter(Boolean).join(', ');
    return String(text).split(',')
      .map(function (c) { return c.trim(); })
      .filter(Boolean)
      .join('\n');
  }

  /**
   * Vyhledá firmu podle IČO.
   * @returns {Promise<{jmeno:string, adresa:string}>}
   * @throws {Error} se srozumitelnou českou hláškou
   */
  async function najdi(ico) {
    const cistke = String(ico).replace(/\D/g, '');
    if (cistke.length !== 8) throw new Error('IČO musí mít 8 číslic.');

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error('Telefon je offline. Vyplňte údaje ručně.');
    }

    const prerus = new AbortController();
    const casovac = setTimeout(function () { prerus.abort(); }, TIMEOUT_MS);
    let odpoved;
    try {
      odpoved = await fetch(URL_ARES + cistke, {
        headers: { 'Accept': 'application/json' },
        signal: prerus.signal
      });
    } catch (e) {
      clearTimeout(casovac);
      throw new Error(e && e.name === 'AbortError'
        ? 'ARES neodpověděl do 10 s. Vyplňte údaje ručně.'
        : 'ARES není dostupný. Vyplňte údaje ručně.');
    }
    clearTimeout(casovac);

    if (odpoved.status === 404) throw new Error('ARES toto IČO nezná. Vyplňte údaje ručně.');
    if (!odpoved.ok) throw new Error('ARES vrátil chybu ' + odpoved.status + '. Vyplňte údaje ručně.');

    let data;
    try {
      data = await odpoved.json();
    } catch (e) {
      throw new Error('Odpověď ARESu se nepodařilo přečíst.');
    }

    return {
      jmeno: data.obchodniJmeno || '',
      adresa: adresa(data.sidlo)
    };
  }

  App.ares = { najdi: najdi };
})(window.App = window.App || {});

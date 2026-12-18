/* Peníze a čísla.
 *
 * Částky se vnitřně drží jako CELÉ HALÉŘE. Násobení a sčítání desetinných
 * čísel v prohlížeči dává drobné odchylky (0,1 + 0,2 není přesně 0,3);
 * u celých haléřů tahle třída chyb neexistuje.
 */
(function (App) {
  'use strict';

  /** '1 200,50' i '1200.5' → 120050 haléřů. Nesmysl → 0. */
  function naHalere(text) {
    const n = cislo(text);
    return Math.round(n * 100);
  }

  /** '2,5' → 2.5. Používá se pro množství, které není peníze. */
  function cislo(text) {
    if (typeof text === 'number') return isFinite(text) ? text : 0;
    const ocisteny = String(text == null ? '' : text)
      .replace(/\s/g, '')
      .replace(/ /g, '')
      .replace(',', '.');
    const n = parseFloat(ocisteny);
    return isFinite(n) ? n : 0;
  }

  /** Množství × cena za MJ, zaokrouhleno na celý haléř. */
  function radekCelkem(mnozstvi, cenaHalere) {
    return Math.round(cislo(mnozstvi) * cenaHalere);
  }

  /** 120050 → '1 200,50 Kč'. Celé koruny se píšou bez haléřů. */
  function kc(halere) {
    const koruny = Math.round(halere) / 100;
    const desetin = Math.round(halere) % 100 === 0 ? 0 : 2;
    return koruny.toLocaleString('cs-CZ', {
      minimumFractionDigits: desetin,
      maximumFractionDigits: 2
    }) + ' Kč';
  }

  /** 120050 → '1200,50' do vstupního pole. */
  function doPole(halere) {
    if (!halere) return '';
    const koruny = Math.round(halere) / 100;
    return String(koruny).replace('.', ',');
  }

  /** 2.5 → '2,5' */
  function mnozstviDoPole(n) {
    return String(cislo(n)).replace('.', ',');
  }

  /** Zaokrouhlení na celé koruny: vrací částku v haléřích. */
  function naKoruny(halere) {
    return Math.round(halere / 100) * 100;
  }

  /* ---------- data ---------- */

  function dnes(posun) {
    const d = new Date();
    d.setDate(d.getDate() + (posun || 0));
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString().slice(0, 10);
  }

  /** '2026-09-27' → '27. 9. 2026' */
  function den(iso) {
    if (!iso) return '';
    const casti = String(iso).split('-');
    if (casti.length !== 3) return iso;
    return `${+casti[2]}. ${+casti[1]}. ${casti[0]}`;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /** Skloňování: 1 položka, 2–4 položky, 5+ položek. */
  function polozek(n) {
    if (n === 1) return '1 položka';
    if (n >= 2 && n <= 4) return n + ' položky';
    return n + ' položek';
  }

  /** Skloňování: 1 faktura, 2–4 faktury, 5+ faktur. */
  function faktur(n) {
    if (n === 1) return '1 faktura';
    if (n >= 2 && n <= 4) return n + ' faktury';
    return n + ' faktur';
  }

  App.penize = {
    naHalere: naHalere,
    cislo: cislo,
    radekCelkem: radekCelkem,
    kc: kc,
    doPole: doPole,
    mnozstviDoPole: mnozstviDoPole,
    naKoruny: naKoruny,
    dnes: dnes,
    den: den,
    esc: esc,
    polozek: polozek,
    faktur: faktur
  };
})(window.App = window.App || {});

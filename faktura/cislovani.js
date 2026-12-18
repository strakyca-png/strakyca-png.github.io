/* Číselné řady.
 *
 * Hlavní řada:     202601, 202602 … (rok + pořadí, nejméně dvě místa)
 * Hotovostní řada: 501, 502 …       (jen u plateb hotově)
 *
 * Číslo se přiděluje AŽ PŘI VYSTAVENÍ, v jednom kroku se zápisem faktury.
 * Dokud je doklad rozepsaný, žádné číslo nemá — rozepsáním a zahozením
 * faktury se tedy řada neprohořívá a v archivu nevznikají díry.
 */
(function (App) {
  'use strict';

  const ZACATEK_HLAVNI = 0;
  const ZACATEK_HOTOVOST = 500;

  function rok() {
    return new Date().getFullYear();
  }

  /** Stav řady pro daný rok; s novým rokem začíná znovu. */
  function stav(rada, zacatek) {
    const vse = App.ulozeni.rady();
    const r = vse[rada];
    if (!r || Number(r.rok) !== rok()) return { rok: rok(), n: zacatek };
    return { rok: Number(r.rok), n: Number(r.n) };
  }

  /** Jaké číslo dostane příští faktura — jen náhled, nic nespotřebuje. */
  function nahledHlavni() {
    const s = stav('hlavni', ZACATEK_HLAVNI);
    return formatHlavni(s.rok, s.n + 1);
  }

  function nahledHotovost() {
    const s = stav('hotovost', ZACATEK_HOTOVOST);
    return String(s.n + 1);
  }

  function formatHlavni(r, n) {
    return String(r) + String(n).padStart(2, '0');
  }

  /**
   * Přidělí čísla a hned je uloží. Volá se jen z vystavení faktury.
   * @param {boolean} hotove  přidělit i číslo z hotovostní řady
   * @returns {{cislo:string, cisloHotovost:string}}
   */
  function prideL(hotove) {
    const vse = App.ulozeni.rady();

    const h = stav('hlavni', ZACATEK_HLAVNI);
    h.n += 1;
    vse.hlavni = h;

    let cisloHotovost = '';
    if (hotove) {
      const hot = stav('hotovost', ZACATEK_HOTOVOST);
      hot.n += 1;
      vse.hotovost = hot;
      cisloHotovost = String(hot.n);
    }

    App.ulozeni.ulozRady(vse);
    return { cislo: formatHlavni(h.rok, h.n), cisloHotovost: cisloHotovost };
  }

  /** Stav obou řad před přidělením — pro případ, že uložení faktury selže. */
  function snimek() {
    return App.ulozeni.rady();
  }

  /** Vrátí řady do stavu před přidělením. Číslo se tím uvolní zpátky. */
  function vratZpet(stav) {
    App.ulozeni.ulozRady(stav);
  }

  /** '202603' + '501' → '202603 (501)' */
  function plne(cislo, cisloHotovost) {
    if (!cislo) return '';
    return cisloHotovost ? cislo + ' (' + cisloHotovost + ')' : cislo;
  }

  App.cislovani = {
    nahledHlavni: nahledHlavni,
    nahledHotovost: nahledHotovost,
    pridel: prideL,
    snimek: snimek,
    vratZpet: vratZpet,
    plne: plne
  };
})(window.App = window.App || {});

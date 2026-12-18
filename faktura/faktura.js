/* Rozepsaná faktura: stav formuláře, přepočet, vystavení.
 *
 * Rozepsaný doklad je DRAFT a číslo nemá. Teprve „Vystavit" mu přidělí
 * číslo, uloží ho do archivu i s opsanými údaji dodavatele a odběratele
 * a rozepsaný doklad zahodí.
 */
(function (App) {
  'use strict';

  const P = App.penize;

  /** Prázdný rozepsaný doklad. */
  function novy() {
    return {
      odbJmeno: '', odbAdresa: '', odbIco: '',
      uhrada: 'hotově',
      vystaveno: P.dnes(0),
      plneni: P.dnes(0),
      splatnost: P.dnes(14),
      poznamka: '',
      zaokrouhlit: true,
      polozky: [prazdnaPolozka()]
    };
  }

  function prazdnaPolozka() {
    return { popis: '', mnozstvi: '1', mj: 'ks', cena: '' };
  }

  /* ---------- výpočty ---------- */

  /** Mezisoučet v haléřích. */
  function mezisoucet(doklad) {
    return (doklad.polozky || []).reduce(function (soucet, p) {
      return soucet + P.radekCelkem(p.mnozstvi, P.naHalere(p.cena));
    }, 0);
  }

  /** Celkem k úhradě v haléřích, se zaokrouhlením na koruny když je zapnuté. */
  function celkem(doklad) {
    const s = mezisoucet(doklad);
    return doklad.zaokrouhlit ? P.naKoruny(s) : s;
  }

  /** Položky, které mají co ukázat — prázdné řádky se na doklad netisknou. */
  function vyplnenePolozky(doklad) {
    return (doklad.polozky || []).filter(function (p) {
      return String(p.popis).trim() || P.naHalere(p.cena);
    });
  }

  /* ---------- vystavení ---------- */

  /**
   * Vystaví fakturu: přidělí číslo, uloží do archivu, vrátí uložený doklad.
   * @throws {Error} když doklad nemá co vystavit nebo se nepodaří uložit
   */
  function vystav(doklad, nastaveni) {
    const polozky = vyplnenePolozky(doklad);
    if (!polozky.length) throw new Error('Faktura nemá žádnou položku.');
    if (!String(doklad.odbJmeno).trim()) throw new Error('Chybí jméno odběratele.');

    const hotove = doklad.uhrada === 'hotově';
    // Stav řad si schováme: když uložení selže, číslo musíme vrátit zpátky,
    // jinak by v řadě zůstala díra po faktuře, která nikdy nevznikla.
    const radyPred = App.cislovani.snimek();
    const cisla = App.cislovani.pridel(hotove);

    const ulozena = {
      id: 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      cislo: cisla.cislo,
      cisloHotovost: cisla.cisloHotovost,
      stav: 'vystavena',
      vystaveno: doklad.vystaveno,
      plneni: doklad.plneni || doklad.vystaveno,
      splatnost: doklad.splatnost,
      uhrada: doklad.uhrada,
      poznamka: doklad.poznamka,
      zaokrouhlit: !!doklad.zaokrouhlit,
      // Opis obou stran: pozdější přejmenování zákazníka nesmí změnit
      // fakturu, která už byla vystavena a vytištěna.
      dodavatel: {
        jmeno: nastaveni.jmeno, adresa: nastaveni.adresa, ico: nastaveni.ico,
        tel: nastaveni.tel, ucet: nastaveni.ucet,
        dph: nastaveni.dph, rejstrik: nastaveni.rejstrik
      },
      odberatel: {
        jmeno: doklad.odbJmeno, adresa: doklad.odbAdresa, ico: doklad.odbIco
      },
      polozky: polozky.map(function (p) {
        const cenaHal = P.naHalere(p.cena);
        return {
          popis: String(p.popis).trim(),
          mnozstvi: P.cislo(p.mnozstvi),
          mj: String(p.mj).trim() || 'ks',
          cenaHalere: cenaHal,
          celkemHalere: P.radekCelkem(p.mnozstvi, cenaHal)
        };
      }),
      mezisoucetHalere: mezisoucet(doklad),
      celkemHalere: celkem(doklad),
      vytvoreno: new Date().toISOString()
    };

    const vsechny = App.ulozeni.faktury();
    vsechny.unshift(ulozena);
    if (!App.ulozeni.ulozFaktury(vsechny)) {
      App.cislovani.vratZpet(radyPred);
      throw new Error(App.ulozeni.chyba() || 'Fakturu se nepodařilo uložit.');
    }
    return ulozena;
  }

  /** Storno: vystavená faktura se nemaže, jen označí. Číslo zůstává obsazené. */
  function storno(id) {
    const vsechny = App.ulozeni.faktury();
    const f = vsechny.find(function (x) { return x.id === id; });
    if (!f) return false;
    f.stav = 'storno';
    f.stornoKdy = new Date().toISOString();
    return App.ulozeni.ulozFaktury(vsechny);
  }

  /** Z uložené faktury udělá nový rozepsaný doklad (kopie). */
  function jakoKopie(f) {
    return {
      odbJmeno: f.odberatel.jmeno,
      odbAdresa: f.odberatel.adresa,
      odbIco: f.odberatel.ico,
      uhrada: f.uhrada,
      vystaveno: P.dnes(0),
      plneni: P.dnes(0),
      splatnost: P.dnes(14),
      poznamka: f.poznamka,
      zaokrouhlit: !!f.zaokrouhlit,
      polozky: f.polozky.map(function (p) {
        return {
          popis: p.popis,
          mnozstvi: P.mnozstviDoPole(p.mnozstvi),
          mj: p.mj,
          cena: P.doPole(p.cenaHalere)
        };
      })
    };
  }

  App.faktura = {
    novy: novy,
    prazdnaPolozka: prazdnaPolozka,
    mezisoucet: mezisoucet,
    celkem: celkem,
    vyplnenePolozky: vyplnenePolozky,
    vystav: vystav,
    storno: storno,
    jakoKopie: jakoKopie
  };
})(window.App = window.App || {});

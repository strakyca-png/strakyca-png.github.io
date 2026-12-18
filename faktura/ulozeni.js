/* Úložiště.
 *
 * Jediné místo, které sahá na paměť prohlížeče. Nic jiného v aplikaci
 * nesmí volat localStorage přímo — tím zůstává jasné, kde data vznikají.
 */
(function (App) {
  'use strict';

  const K = {
    nastaveni: 'pila.v2.nastaveni',
    obrazky:   'pila.v2.obrazky',
    zakaznici: 'pila.v2.zakaznici',
    cenik:     'pila.v2.cenik',
    rady:      'pila.v2.rady',
    faktury:   'pila.v2.faktury',
    draft:     'pila.v2.draft'
  };

  // Klíče první verze — kvůli jednorázovému převodu starých dat.
  const K1 = {
    nast: 'pila.nast', zak: 'pila.zak',
    cit: 'pila.citac', citH: 'pila.citacH', draft: 'pila.draft'
  };

  const VYCHOZI_NASTAVENI = {
    jmeno: '', adresa: '', ico: '', tel: '', ucet: '',
    dph: 'Nejsem plátcem DPH.',
    rejstrik: 'Zapsán v živnostenském rejstříku.'
  };

  let posledniChyba = '';

  /** Umí tenhle prohlížeč vůbec něco uložit? V anonymním okně nemusí. */
  function dostupne() {
    try {
      const zkouska = 'pila.v2.zkouska';
      localStorage.setItem(zkouska, '1');
      localStorage.removeItem(zkouska);
      return true;
    } catch (e) {
      return false;
    }
  }

  /** Obrázek smí být jen obrázek — ze zálohy může přijít cokoliv. */
  function ciskyObrazek(hodnota) {
    return (typeof hodnota === 'string' && /^data:image\/(png|jpeg|gif|webp);base64,/.test(hodnota))
      ? hodnota : '';
  }

  function cti(klic, vychozi) {
    try {
      const v = localStorage.getItem(klic);
      return v ? JSON.parse(v) : vychozi;
    } catch (e) {
      return vychozi;
    }
  }

  function zapis(klic, hodnota) {
    try {
      localStorage.setItem(klic, JSON.stringify(hodnota));
      posledniChyba = '';
      return true;
    } catch (e) {
      posledniChyba = (e && e.name === 'QuotaExceededError')
        ? 'Paměť prohlížeče je plná. Zazálohujte data a odeberte obrázky nebo staré faktury.'
        : 'Data se nepodařilo uložit: ' + (e && e.message ? e.message : e);
      return false;
    }
  }

  /* ---------- jednotlivé části ---------- */

  function nastaveni()            { return Object.assign({}, VYCHOZI_NASTAVENI, cti(K.nastaveni, {})); }
  function ulozNastaveni(n)       { return zapis(K.nastaveni, n); }

  function obrazky() {
    const o = cti(K.obrazky, {});
    return {
      logo: ciskyObrazek(o && o.logo),
      razitko: ciskyObrazek(o && o.razitko),
      podpis: ciskyObrazek(o && o.podpis)
    };
  }
  function ulozObrazky(o)         { return zapis(K.obrazky, o); }

  function zakaznici()            { const z = cti(K.zakaznici, []); return Array.isArray(z) ? z : []; }
  function ulozZakazniky(z)       { return zapis(K.zakaznici, z); }

  function cenik()                { const c = cti(K.cenik, []); return Array.isArray(c) ? c : []; }
  function ulozCenik(c)           { return zapis(K.cenik, c); }

  function faktury() {
    const f = cti(K.faktury, []);
    if (!Array.isArray(f)) return [];
    // Poškozený nebo cizí záznam do archivu nepustíme, jinak by shodil výpis.
    return f.filter(function (x) {
      return x && typeof x === 'object' && x.id && x.cislo
        && x.dodavatel && x.odberatel && Array.isArray(x.polozky);
    });
  }
  function ulozFaktury(f)         { return zapis(K.faktury, f); }

  function draft()                { return cti(K.draft, null); }
  function ulozDraft(d)           { return zapis(K.draft, d); }
  function smazDraft()            { try { localStorage.removeItem(K.draft); } catch (e) {} }

  function rady()                 { return cti(K.rady, { hlavni: null, hotovost: null }); }
  function ulozRady(r)            { return zapis(K.rady, r); }

  /* ---------- záloha a obnova ---------- */

  function zaloha() {
    return {
      format: 'faktura-pila',
      verze: 2,
      kdy: new Date().toISOString(),
      nastaveni: nastaveni(),
      obrazky: obrazky(),
      zakaznici: zakaznici(),
      cenik: cenik(),
      rady: rady(),
      faktury: faktury(),
      draft: draft()
    };
  }

  /** Přijme zálohu verze 2 i starou verze 1. Vrací počet obnovených částí. */
  function obnov(data) {
    if (!data || data.format !== 'faktura-pila') return 0;
    if (Number(data.verze) === 1) return obnovV1(data);

    // Ze zálohy může přijít cokoliv — bereme jen to, co má správný tvar.
    const obr = data.obrazky || {};
    let n = 0;
    const casti = [
      [K.nastaveni, (data.nastaveni && typeof data.nastaveni === 'object') ? data.nastaveni : null],
      [K.obrazky, {
        logo: ciskyObrazek(obr.logo),
        razitko: ciskyObrazek(obr.razitko),
        podpis: ciskyObrazek(obr.podpis)
      }],
      [K.zakaznici, Array.isArray(data.zakaznici) ? data.zakaznici : null],
      [K.cenik, Array.isArray(data.cenik) ? data.cenik : null],
      [K.rady, (data.rady && typeof data.rady === 'object') ? data.rady : null],
      [K.faktury, Array.isArray(data.faktury) ? data.faktury : null],
      [K.draft, (data.draft && typeof data.draft === 'object') ? data.draft : null]
    ];
    for (const [klic, hodnota] of casti) {
      if (hodnota === undefined || hodnota === null) continue;
      if (zapis(klic, hodnota)) n++;
    }
    return n;
  }

  /** Stará záloha: nastavení i obrázky byly v jednom objektu, faktury chyběly. */
  function obnovV1(data) {
    let n = 0;
    const s = data.nast || {};
    if (zapis(K.nastaveni, {
      jmeno: s.jmeno || '', adresa: s.adresa || '', ico: s.ico || '',
      tel: s.tel || '', ucet: s.ucet || '',
      dph: s.dph || VYCHOZI_NASTAVENI.dph,
      rejstrik: VYCHOZI_NASTAVENI.rejstrik
    })) n++;
    if (zapis(K.obrazky, {
      logo: s.logo || '', razitko: s.razitko || '', podpis: s.podpis || ''
    })) n++;
    if (Array.isArray(data.zak) && zapis(K.zakaznici, data.zak)) n++;
    if (data.cit || data.citH) {
      if (zapis(K.rady, { hlavni: data.cit || null, hotovost: data.citH || null })) n++;
    }
    return n;
  }

  /** Jednorázový převod dat z první verze, pokud v2 ještě nic nemá. */
  function prevedStaraData() {
    const uzMame = localStorage.getItem(K.nastaveni) || localStorage.getItem(K.faktury);
    if (uzMame) return false;
    const stare = cti(K1.nast, null);
    if (!stare) return false;
    obnovV1({
      format: 'faktura-pila', verze: 1,
      nast: stare,
      zak: cti(K1.zak, []),
      cit: cti(K1.cit, null),
      citH: cti(K1.citH, null)
    });
    return true;
  }

  function smazVse() {
    for (const klic of Object.values(K)) {
      try { localStorage.removeItem(klic); } catch (e) {}
    }
  }

  App.ulozeni = {
    nastaveni: nastaveni, ulozNastaveni: ulozNastaveni,
    obrazky: obrazky, ulozObrazky: ulozObrazky,
    zakaznici: zakaznici, ulozZakazniky: ulozZakazniky,
    cenik: cenik, ulozCenik: ulozCenik,
    faktury: faktury, ulozFaktury: ulozFaktury,
    draft: draft, ulozDraft: ulozDraft, smazDraft: smazDraft,
    rady: rady, ulozRady: ulozRady,
    zaloha: zaloha, obnov: obnov,
    prevedStaraData: prevedStaraData,
    smazVse: smazVse,
    dostupne: dostupne,
    chyba: function () { return posledniChyba; }
  };
})(window.App = window.App || {});

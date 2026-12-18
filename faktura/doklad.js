/* Tiskový doklad.
 *
 * Náhled rozepsané faktury i opakovaný tisk z archivu kreslí tatáž funkce.
 * Rozepsaný doklad se proto nejdřív převede na stejný tvar jako uložená
 * faktura — jen bez čísla, které zatím nemá.
 */
(function (App) {
  'use strict';

  const P = App.penize;

  /** Rozepsaný doklad → stejný tvar jako uložená faktura (bez čísla). */
  function zDraftu(doklad, nastaveni) {
    return {
      cislo: '', cisloHotovost: '', stav: 'draft',
      vystaveno: doklad.vystaveno,
      plneni: doklad.plneni || doklad.vystaveno,
      splatnost: doklad.splatnost,
      uhrada: doklad.uhrada,
      poznamka: doklad.poznamka,
      zaokrouhlit: !!doklad.zaokrouhlit,
      dodavatel: {
        jmeno: nastaveni.jmeno, adresa: nastaveni.adresa, ico: nastaveni.ico,
        tel: nastaveni.tel, ucet: nastaveni.ucet,
        dph: nastaveni.dph, rejstrik: nastaveni.rejstrik
      },
      odberatel: {
        jmeno: doklad.odbJmeno, adresa: doklad.odbAdresa, ico: doklad.odbIco
      },
      polozky: App.faktura.vyplnenePolozky(doklad).map(function (p) {
        const cenaHal = P.naHalere(p.cena);
        return {
          popis: p.popis, mnozstvi: P.cislo(p.mnozstvi),
          mj: p.mj || 'ks', cenaHalere: cenaHal,
          celkemHalere: P.radekCelkem(p.mnozstvi, cenaHal)
        };
      }),
      mezisoucetHalere: App.faktura.mezisoucet(doklad),
      celkemHalere: App.faktura.celkem(doklad)
    };
  }

  function hlavicka(f, obrazky) {
    const cis = App.cislovani.plne(f.cislo, f.cisloHotovost);
    return `
    <div class="fak-head">
      <div>
        <h1>Faktura</h1>
        <div class="cislo">${cis ? 'č. ' + P.esc(cis) : 'číslo přidělí vystavení'}</div>
        ${f.stav === 'storno' ? '<div class="razitko-storno">STORNOVÁNO</div>' : ''}
      </div>
      ${obrazky.logo ? `<img class="fak-logo" src="${obrazky.logo}" alt="">` : ''}
    </div>`;
  }

  function strany(f) {
    const d = f.dodavatel, o = f.odberatel;
    const dodatek = [
      d.ico ? 'IČO: ' + P.esc(d.ico) : '',
      d.tel ? 'Tel.: ' + P.esc(d.tel) : ''
    ].filter(Boolean).join('<br>');
    return `
    <div class="strany">
      <div>
        <h3>DODAVATEL</h3>
        <p class="jm">${P.esc(d.jmeno)}</p>
        <p>${P.esc(d.adresa)}</p>
        <p>${dodatek}</p>
      </div>
      <div>
        <h3>ODBĚRATEL</h3>
        <p class="jm">${P.esc(o.jmeno)}</p>
        <p>${P.esc(o.adresa)}</p>
        <p>${o.ico ? 'IČO: ' + P.esc(o.ico) : ''}</p>
      </div>
    </div>`;
  }

  function udaje(f) {
    const prevodem = f.uhrada === 'převodem';
    const polozky = [
      ['Vystaveno', P.den(f.vystaveno)],
      ['Datum plnění', P.den(f.plneni || f.vystaveno)],
      ['Splatnost', P.den(f.splatnost)],
      ['Úhrada', f.uhrada]
    ];
    if (prevodem && f.dodavatel.ucet) {
      polozky.push(['Účet', f.dodavatel.ucet]);
      if (f.cislo) polozky.push(['Variabilní symbol', f.cislo]);
    }
    return '<div class="meta">' + polozky.map(function (par) {
      return `<span><b>${P.esc(par[0])}:</b> ${P.esc(par[1])}</span>`;
    }).join('') + '</div>';
  }

  function tabulka(f) {
    const radky = f.polozky.map(function (p) {
      return `<tr>
        <td>${P.esc(p.popis)}</td>
        <td class="num">${P.esc(P.mnozstviDoPole(p.mnozstvi))} ${P.esc(p.mj)}</td>
        <td class="num">${P.esc(P.kc(p.cenaHalere))}</td>
        <td class="num">${P.esc(P.kc(p.celkemHalere))}</td>
      </tr>`;
    }).join('');
    return `
    <table class="pol">
      <thead><tr>
        <th>Popis</th><th class="num">Množství</th>
        <th class="num">Cena za MJ</th><th class="num">Celkem</th>
      </tr></thead>
      <tbody>${radky || '<tr><td colspan="4">—</td></tr>'}</tbody>
    </table>`;
  }

  function soucty(f) {
    const rozdil = f.celkemHalere - f.mezisoucetHalere;
    const zaokrouhleni = (f.zaokrouhlit && rozdil !== 0)
      ? `<div class="celkem lehky"><span>Zaokrouhlení</span><span>${P.esc(P.kc(rozdil))}</span></div>`
      : '';
    return zaokrouhleni +
      `<div class="celkem"><span>Celkem k úhradě</span><span>${P.esc(P.kc(f.celkemHalere))}</span></div>`;
  }

  function paticka(f, obrazky) {
    const d = f.dodavatel;
    return `
    ${d.dph ? `<div class="dph">${P.esc(d.dph)}</div>` : ''}
    ${f.poznamka && f.poznamka.trim() ? `<div class="pozn">${P.esc(f.poznamka)}</div>` : ''}
    ${d.rejstrik ? `<div class="rejstrik">${P.esc(d.rejstrik)}</div>` : ''}
    <div class="podpis">
      <figure>
        ${obrazky.razitko ? `<img src="${obrazky.razitko}" alt="">` : '<div class="space"></div>'}
        <div class="line">Razítko</div>
      </figure>
      <figure>
        ${obrazky.podpis ? `<img src="${obrazky.podpis}" alt="">` : '<div class="space"></div>'}
        <div class="line">Podpis dodavatele</div>
      </figure>
    </div>`;
  }

  /** Opakuje se na každé tištěné straně, aby šel list identifikovat. */
  function tiskovaPaticka(f) {
    const cis = App.cislovani.plne(f.cislo, f.cisloHotovost);
    return `<div class="tisk-paticka">
      <span>Faktura ${P.esc(cis || '(nevystavená)')} · ${P.esc(f.dodavatel.jmeno)}</span>
      <span>${P.esc(f.odberatel.jmeno)}</span>
    </div>`;
  }

  /** Vykreslí doklad do zadaného prvku. */
  function vykresli(cil, f) {
    const obrazky = App.ulozeni.obrazky();
    cil.innerHTML = hlavicka(f, obrazky) + strany(f) + udaje(f)
      + tabulka(f) + soucty(f) + paticka(f, obrazky) + tiskovaPaticka(f);
  }

  App.doklad = { zDraftu: zDraftu, vykresli: vykresli };
})(window.App = window.App || {});

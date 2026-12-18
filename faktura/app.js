/* Propojení: záložky, formulář odběratele, vystavení, tisk. */
(function (App) {
  'use strict';

  const P = App.penize;
  const $ = function (id) { return document.getElementById(id); };

  let doklad = null;
  let zArchivu = false;   // v záložce Doklad je vykreslená faktura z archivu

  /* ---------- záložky ---------- */

  function prepni(jmeno, bezPrekresleni) {
    ['form', 'nahled', 'archiv', 'nastaveni'].forEach(function (n) {
      $('s-' + n).hidden = (n !== jmeno);
      $('t-' + n).setAttribute('aria-selected', String(n === jmeno));
    });
    // Odchodem z dokladu přestává platit, že se dívám na fakturu z archivu.
    // Bez tohohle by Tisk později vytiskl ji místo rozepsané faktury.
    if (jmeno !== 'nahled') zArchivu = false;
    if (jmeno === 'nahled' && !bezPrekresleni) nahled();
    if (jmeno === 'archiv') App.archiv.vykresli();
    // Hlavička smí hlásit „rozepsaná" jen mimo doklad z archivu, jinak by
    // u vystavené faktury přepsala její číslo.
    if (jmeno !== 'nahled') $('hdrCislo').textContent = 'rozepsaná';
    window.scrollTo(0, 0);
  }

  function nahled() {
    zArchivu = false;
    sesbirej();
    App.doklad.vykresli($('doklad'), App.doklad.zDraftu(doklad, App.ulozeni.nastaveni()));
    $('dokladZdroj').textContent = 'Rozepsaná faktura — číslo dostane až po vystavení.';
    $('hdrCislo').textContent = 'rozepsaná';
  }

  /* ---------- formulář ---------- */

  function naplnFormular() {
    $('odbJmeno').value = doklad.odbJmeno;
    $('odbAdresa').value = doklad.odbAdresa;
    $('ico').value = doklad.odbIco;
    $('uhrada').value = doklad.uhrada;
    $('vystaveno').value = doklad.vystaveno;
    $('plneni').value = doklad.plneni;
    $('splatnost').value = doklad.splatnost;
    $('poznamka').value = doklad.poznamka;
    $('zaokrouhlit').checked = !!doklad.zaokrouhlit;
    App.polozky.nastavDoklad(doklad);
    App.polozky.vykresli();
    prepocti();
  }

  function sesbirej() {
    doklad.odbJmeno = $('odbJmeno').value;
    doklad.odbAdresa = $('odbAdresa').value;
    doklad.odbIco = $('ico').value;
    doklad.uhrada = $('uhrada').value;
    doklad.vystaveno = $('vystaveno').value;
    doklad.plneni = $('plneni').value;
    doklad.splatnost = $('splatnost').value;
    doklad.poznamka = $('poznamka').value;
    doklad.zaokrouhlit = $('zaokrouhlit').checked;
  }

  /** Trvalé varování nahoře — pro věci, které si uživatel musí všimnout. */
  function varuj(text) {
    const e = $('varovani');
    e.textContent = text || '';
    e.hidden = !text;
  }

  function prepocti() {
    sesbirej();
    const pocet = App.faktura.vyplnenePolozky(doklad).length;
    $('barTotal').innerHTML = P.esc(P.kc(App.faktura.celkem(doklad)))
      + '<small>' + P.esc(P.polozek(pocet)) + '</small>';
    const pristi = App.cislovani.nahledHlavni()
      + (doklad.uhrada === 'hotově' ? ' (' + App.cislovani.nahledHotovost() + ')' : '');
    $('pristiCislo').textContent = pristi;
    $('pristiCisloPole').value = pristi + ' — po vystavení';

    // Splatnost před vystavením je skoro vždy překlep.
    const datumSpatne = doklad.vystaveno && doklad.splatnost
      && doklad.splatnost < doklad.vystaveno;
    $('datumPozn').textContent = datumSpatne
      ? 'Splatnost je dřív než datum vystavení — překlep?' : '';
    $('datumPozn').className = 'note' + (datumSpatne ? ' err' : '');

    if (!App.ulozeni.ulozDraft(doklad)) {
      varuj('Rozepsanou fakturu se nedaří uložit: ' + App.ulozeni.chyba()
        + ' Dokud to nespravíte, po zavření stránky o ni přijdete.');
    }
  }

  /* ---------- odběratel ---------- */

  function vyplnZakaznika(z) {
    $('odbJmeno').value = z.jmeno;
    $('odbAdresa').value = z.adresa || '';
    $('ico').value = z.ico || '';
    aresHlaska('');
    prepocti();
  }

  function aresHlaska(text, typ) {
    const e = $('aresMsg');
    e.textContent = text;
    e.className = 'note' + (typ ? ' ' + typ : '');
  }

  async function nactiAres() {
    aresHlaska('Hledám v ARES…');
    try {
      const vysledek = await App.ares.najdi($('ico').value);
      if (vysledek.jmeno) $('odbJmeno').value = vysledek.jmeno;
      if (vysledek.adresa) $('odbAdresa').value = vysledek.adresa;
      aresHlaska('Načteno z ARES.', 'ok');
      prepocti();
    } catch (chyba) {
      aresHlaska(chyba.message, 'err');
    }
  }

  /* ---------- vystavení ---------- */

  async function vystav() {
    sesbirej();
    let ulozena;
    try {
      ulozena = App.faktura.vystav(doklad, App.ulozeni.nastaveni());
    } catch (chyba) {
      prepni('form');
      aresHlaska(chyba.message, 'err');
      await App.dialog.zprava('Fakturu nelze vystavit.\n\n' + chyba.message);
      return;
    }
    App.ulozeni.smazDraft();
    doklad = App.faktura.novy();
    naplnFormular();
    App.archiv.vykresli();
    App.archiv.zobraz(ulozena.id);
    App.dialog.zprava('Faktura ' + App.cislovani.plne(ulozena.cislo, ulozena.cisloHotovost)
      + ' vystavena a uložena do archivu.');
  }

  async function novaFaktura() {
    sesbirej();
    const neprazdna = App.faktura.vyplnenePolozky(doklad).length || String(doklad.odbJmeno).trim();
    if (neprazdna && !await App.dialog.potvrd(
      'Zahodit rozepsanou fakturu?\n\nNebyla vystavena, takže se nikam neuloží.',
      'Zahodit', true)) return;
    App.ulozeni.smazDraft();
    doklad = App.faktura.novy();
    naplnFormular();
    prepni('form');
  }

  function zKopie(novy) {
    doklad = novy;
    naplnFormular();
    prepni('form');
  }

  /* ---------- start ---------- */

  /**
   * Když něco spadne, nesmí zůstat prázdná bílá stránka bez vysvětlení.
   * Uživatel u zákazníka potřebuje vědět, že má psát na papír, ne klikat.
   */
  function hlidejPady() {
    function nahlas(popis) {
      try {
        varuj('Něco se v aplikaci pokazilo: ' + popis
          + ' — zavřete ji a otevřete znovu. Pokud to bude pokračovat, '
          + 'vystavte fakturu jinak a napište mi, co tu stojí.');
      } catch (e) { /* ani hlášení už nesmí shodit víc */ }
    }
    window.addEventListener('error', function (u) {
      nahlas((u && u.message) || 'neznámá chyba');
    });
    window.addEventListener('unhandledrejection', function (u) {
      const d = u && u.reason;
      nahlas((d && d.message) || String(d || 'neznámá chyba'));
    });
  }

  function oAplikaci() {
    const meta = document.querySelector('meta[name="verze"]');
    const verze = meta ? meta.getAttribute('content') : '?';
    const kde = location.protocol === 'file:' ? 'otevřeno ze souboru' : location.host;
    const offline = ('serviceWorker' in navigator) ? 'ano' : 'neumí tenhle prohlížeč';
    $('oAplikaci').textContent =
      'Verze ' + verze + ' · ' + kde + ' · provoz bez signálu: ' + offline
      + ' · ' + App.penize.faktur(App.ulozeni.faktury().length) + ' v archivu';
  }

  function start() {
    hlidejPady();
    if (!App.ulozeni.dostupne()) {
      varuj('Tenhle prohlížeč nesmí nic ukládat — nejspíš anonymní okno nebo '
        + 'zakázaná data stránek. Fakturu vystavíte a vytisknete, ale po zavření '
        + 'se neuloží nic: ani archiv, ani zákazníci, ani číselné řady.');
    }
    App.ulozeni.prevedStaraData();
    doklad = App.faktura.srovnej(App.ulozeni.draft());

    document.getElementById('mj-volby').innerHTML =
      App.polozky.MJ.map(function (m) { return '<option value="' + m + '">'; }).join('');

    App.polozky.init(doklad, prepocti);
    App.zakaznici.init(vyplnZakaznika);
    App.archiv.init(zKopie);

    naplnFormular();
    App.zakaznici.vykresli();
    App.polozky.vykresliCenik();
    App.nastaveni.naplnFormular();

    ['odbJmeno', 'odbAdresa', 'ico', 'uhrada', 'vystaveno', 'plneni',
      'splatnost', 'poznamka', 'zaokrouhlit'].forEach(function (id) {
      $(id).addEventListener('input', prepocti);
      $(id).addEventListener('change', prepocti);
    });

    document.querySelectorAll('button[data-mic]').forEach(function (b) {
      App.hlas.pripoj(b, $(b.dataset.mic));
    });
    if (!App.hlas.dostupne()) {
      App.hlas.stav('Diktování tenhle prohlížeč neumí. Použijte mikrofon na klávesnici.');
    }

    App.nastaveni.OBRAZKY.forEach(function (par) {
      $('f-' + par[0]).addEventListener('change', function () {
        App.nastaveni.nahraj(this, par[0]);
      });
    });

    vazby();
    oAplikaci();
    $('hdrCislo').textContent = 'rozepsaná';
    prepocti();
  }

  function vazby() {
    const klik = {
      't-form': function () { prepni('form'); },
      't-nahled': function () { prepni('nahled'); },
      't-archiv': function () { prepni('archiv'); },
      't-nastaveni': function () { prepni('nastaveni'); },
      'bNovaFaktura': novaFaktura,
      'bPridejPolozku': function () { App.polozky.pridej(); },
      'bAres': nactiAres,
      'bUlozZakaznika': function () {
        const v = App.zakaznici.uloz($('odbJmeno').value, $('odbAdresa').value, $('ico').value);
        aresHlaska(v.zprava, v.ok ? 'ok' : 'err');
      },
      'bVycisti': function () {
        $('odbJmeno').value = ''; $('odbAdresa').value = ''; $('ico').value = '';
        aresHlaska(''); prepocti();
      },
      'bNahled': function () { prepni('nahled'); },
      'bVystav': vystav,
      'bTisk': function () {
        // Na doklad se musí i přepnout: skrytá záložka se vytiskne jako
        // prázdný papír, protože tiskový styl skryté sekce nekreslí.
        prepni('nahled', zArchivu);
        setTimeout(function () {
          try {
            window.print();
          } catch (e) {
            App.dialog.zprava('Tisk v tomhle náhledu nejde spustit.\n\n'
              + 'Funguje v aplikaci přidané na plochu. Tam dejte Tisk a vyberte tiskárnu, '
              + 'nebo „Uložit jako PDF".');
          }
        }, 120);
      },
      'bUlozNastaveni': function () {
        if (App.nastaveni.ulozZFormulare()) App.nastaveni.hlaska('Uloženo.', 'ok');
      },
      'bZalohuj': App.nastaveni.zalohuj,
      'bObnov': function () { $('f-zaloha').click(); },
      'bSmazVse': App.nastaveni.smazVse
    };
    Object.keys(klik).forEach(function (id) {
      const prvek = $(id);
      if (prvek) prvek.addEventListener('click', klik[id]);
    });
    $('f-zaloha').addEventListener('change', function () {
      App.nastaveni.obnovZeSouboru(this);
    });
    $('hledat').addEventListener('input', function () { App.archiv.vykresli(); });
    $('t-nahled').addEventListener('click', function () { zArchivu = false; });
  }

  App.app = { prepni: function (j, b) { if (b) zArchivu = true; prepni(j, b); }, start: start };
  document.addEventListener('DOMContentLoaded', start);
})(window.App = window.App || {});

/* Nastavení: hlavička dodavatele, obrázky, záloha a obnova. */
(function (App) {
  'use strict';

  const POLE = ['jmeno', 'adresa', 'ico', 'tel', 'ucet', 'dph', 'rejstrik'];
  const OBRAZKY = [
    ['logo', 'Logo do hlavičky'],
    ['razitko', 'Razítko'],
    ['podpis', 'Podpis']
  ];
  const MAX_STRANA = 700; // px — větší obrázek nemá na A4 co dělat a jen zabírá paměť

  function naplnFormular() {
    const n = App.ulozeni.nastaveni();
    POLE.forEach(function (klic) {
      const prvek = document.getElementById('dod_' + klic);
      if (!prvek) return;
      prvek.value = n[klic] || '';
      // Hlavička se ukládá průběžně. Spoléhat jen na tlačítko znamenalo,
      // že vyplněné údaje po přepnutí záložky tiše zmizely.
      prvek.addEventListener('input', function () { ulozZFormulare(); });
    });
    vykresliObrazky();
  }

  function ulozZFormulare() {
    const n = App.ulozeni.nastaveni();
    POLE.forEach(function (klic) {
      const prvek = document.getElementById('dod_' + klic);
      if (prvek) n[klic] = prvek.value.trim();
    });
    if (!App.ulozeni.ulozNastaveni(n)) {
      hlaska(App.ulozeni.chyba(), 'err');
      return false;
    }
    return true;
  }

  /* ---------- obrázky ---------- */

  function vykresliObrazky() {
    const obr = App.ulozeni.obrazky();
    OBRAZKY.forEach(function (par) {
      const klic = par[0];
      const box = document.getElementById('th-' + klic);
      if (!box) return;
      box.innerHTML = obr[klic]
        ? `<img src="${obr[klic]}" alt="${par[1]}"><button class="btn small ghost" type="button" data-rm="${klic}">Odebrat</button>`
        : '<span class="note">Zatím nenahráno.</span>';
      const b = box.querySelector('button[data-rm]');
      if (b) b.addEventListener('click', function () {
        const o = App.ulozeni.obrazky();
        o[klic] = '';
        App.ulozeni.ulozObrazky(o);
        vykresliObrazky();
      });
    });
  }

  function nahraj(input, klic) {
    const soubor = input.files && input.files[0];
    input.value = '';
    if (!soubor) return;
    const ctecka = new FileReader();
    ctecka.onload = function () {
      const img = new Image();
      img.onload = function () {
        const mer = Math.min(1, MAX_STRANA / img.width, MAX_STRANA / img.height);
        const platno = document.createElement('canvas');
        platno.width = Math.round(img.width * mer);
        platno.height = Math.round(img.height * mer);
        platno.getContext('2d').drawImage(img, 0, 0, platno.width, platno.height);
        const o = App.ulozeni.obrazky();
        o[klic] = platno.toDataURL('image/png');
        if (!App.ulozeni.ulozObrazky(o)) {
          o[klic] = '';
          App.ulozeni.ulozObrazky(o);
          hlaska('Obrázek se nevešel do paměti. Zkuste menší soubor.', 'err');
        }
        vykresliObrazky();
      };
      img.onerror = function () { hlaska('Tenhle soubor se nepodařilo načíst jako obrázek.', 'err'); };
      img.src = ctecka.result;
    };
    ctecka.onerror = function () { hlaska('Soubor se nepodařilo přečíst.', 'err'); };
    ctecka.readAsDataURL(soubor);
  }

  /* ---------- záloha ---------- */

  async function zalohuj() {
    const text = JSON.stringify(App.ulozeni.zaloha(), null, 1);
    const nazev = 'faktura-zaloha-' + App.penize.dnes(0) + '.json';
    hlaska('Připravuji zálohu…');

    // V náhledu na claude.ai nesmí stránka stahovat sama; tam vede cesta
    // přes povolené rozhraní. Na vlastní adrese stačí obyčejný odkaz.
    let ulozeni = null;
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        ulozeni = await window.claude.use('downloads');
      }
    } catch (e) { ulozeni = null; }

    if (ulozeni) {
      try {
        await ulozeni.save({ filename: nazev, data: text });
        hlaska('Záloha uložena.', 'ok');
      } catch (chyba) {
        const kod = chyba && chyba.code;
        hlaska(kod === 'declined'
          ? 'Uložení jste odmítli — záloha nevznikla.'
          : 'Zálohu se nepodařilo uložit (' + (kod || chyba) + ').', 'err');
      }
      return;
    }

    try {
      const blob = new Blob([text], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = nazev;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      hlaska('Záloha uložena mezi stažené soubory.', 'ok');
    } catch (e) {
      hlaska('Zálohu se nepodařilo uložit: ' + e.message, 'err');
    }
  }

  function obnovZeSouboru(input) {
    const soubor = input.files && input.files[0];
    input.value = '';
    if (!soubor) return;
    const ctecka = new FileReader();
    ctecka.onload = async function () {
      let data;
      try { data = JSON.parse(ctecka.result); }
      catch (e) { hlaska('Tenhle soubor není záloha — nejde přečíst.', 'err'); return; }
      if (!data || data.format !== 'faktura-pila') {
        hlaska('Tenhle soubor není záloha z této aplikace.', 'err');
        return;
      }
      if (!await App.dialog.potvrd(
        'Obnovit ze zálohy?\n\nSoučasná hlavička, zákazníci, ceník, číselné řady i archiv se přepíšou.',
        'Obnovit', true)) return;
      const n = App.ulozeni.obnov(data);
      if (!n) { hlaska('Záloha neobsahovala žádná data.', 'err'); return; }
      await App.dialog.zprava('Obnoveno. Stránka se teď načte znovu.');
      location.reload();
    };
    ctecka.onerror = function () { hlaska('Soubor se nepodařilo načíst.', 'err'); };
    ctecka.readAsText(soubor);
  }

  async function smazVse() {
    if (!await App.dialog.potvrd(
      'Smazat hlavičku, zákazníky, ceník, číselné řady i celý archiv faktur?\n\nTohle nejde vzít zpět. Nejdřív si udělejte zálohu.',
      'Pokračovat', true)) return;
    if (!await App.dialog.potvrd(
      'Opravdu? Archiv vystavených faktur se smaže také.',
      'Ano, smazat vše', true)) return;
    App.ulozeni.smazVse();
    location.reload();
  }

  function hlaska(text, typ) {
    const e = document.getElementById('nastStav');
    if (e) { e.textContent = text; e.className = 'note' + (typ ? ' ' + typ : ''); }
  }

  App.nastaveni = {
    naplnFormular: naplnFormular,
    ulozZFormulare: ulozZFormulare,
    nahraj: nahraj,
    zalohuj: zalohuj,
    obnovZeSouboru: obnovZeSouboru,
    smazVse: smazVse,
    hlaska: hlaska,
    OBRAZKY: OBRAZKY
  };
})(window.App = window.App || {});

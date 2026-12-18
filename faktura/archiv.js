/* Archiv vystavených faktur.
 *
 * Vystavená faktura se nemaže. Jde ji otevřít, znovu vytisknout, použít
 * jako předlohu pro novou, nebo stornovat — číslo přitom zůstává obsazené,
 * aby v řadě nevznikaly díry.
 */
(function (App) {
  'use strict';

  const P = App.penize;
  let naKopii = function () {};

  function init(kopiruj) { naKopii = kopiruj || function () {}; }

  function vykresli() {
    const box = document.getElementById('archiv');
    const faktury = App.ulozeni.faktury();
    box.innerHTML = '';

    if (!faktury.length) {
      box.innerHTML = '<p class="note">Zatím jste nevystavili žádnou fakturu. Vystavené se ukládají sem.</p>';
      return;
    }

    faktury.forEach(function (f) {
      const d = document.createElement('div');
      d.className = 'zaznam' + (f.stav === 'storno' ? ' storno' : '');
      d.innerHTML = `
        <div class="hlavni">
          <div class="cis">${P.esc(App.cislovani.plne(f.cislo, f.cisloHotovost))}</div>
          <div class="kdo">${P.esc(f.odberatel.jmeno || '—')}</div>
          <div class="kdy">${P.esc(P.den(f.vystaveno))} · ${P.esc(f.uhrada)}</div>
          <div class="akce">
            <button class="btn small" type="button" data-tisk="${f.id}">Zobrazit a vytisknout</button>
            <button class="btn small ghost" type="button" data-kopie="${f.id}">Nová podle této</button>
            ${f.stav === 'storno' ? '' : `<button class="btn small ghost" type="button" data-storno="${f.id}">Storno</button>`}
          </div>
        </div>
        <div class="castka">${P.esc(P.kc(f.celkemHalere))}</div>`;
      box.appendChild(d);
    });

    box.querySelectorAll('button[data-tisk]').forEach(function (b) {
      b.addEventListener('click', function () { zobraz(b.dataset.tisk); });
    });
    box.querySelectorAll('button[data-kopie]').forEach(function (b) {
      b.addEventListener('click', function () {
        const f = najdi(b.dataset.kopie);
        if (f) naKopii(App.faktura.jakoKopie(f));
      });
    });
    box.querySelectorAll('button[data-storno]').forEach(function (b) {
      b.addEventListener('click', async function () {
        const f = najdi(b.dataset.storno);
        if (!f) return;
        const cis = App.cislovani.plne(f.cislo, f.cisloHotovost);
        if (!await App.dialog.potvrd(
          'Stornovat fakturu ' + cis + '?\n\nZůstane v archivu označená jako storno. Číslo se znovu nepoužije.',
          'Stornovat', true)) return;
        App.faktura.storno(f.id);
        vykresli();
      });
    });
  }

  function najdi(id) {
    return App.ulozeni.faktury().find(function (f) { return f.id === id; });
  }

  /** Vykreslí uloženou fakturu do záložky Doklad a přepne na ni. */
  function zobraz(id) {
    const f = najdi(id);
    if (!f) return;
    const cis = App.cislovani.plne(f.cislo, f.cisloHotovost);
    App.doklad.vykresli(document.getElementById('doklad'), f);
    document.getElementById('dokladZdroj').textContent =
      'Z archivu: faktura ' + cis + (f.stav === 'storno' ? ' — stornovaná' : '');
    document.getElementById('hdrCislo').textContent = 'č. ' + cis;
    App.app.prepni('nahled', true);
  }

  App.archiv = { init: init, vykresli: vykresli, zobraz: zobraz };
})(window.App = window.App || {});

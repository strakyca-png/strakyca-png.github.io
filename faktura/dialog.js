/* Dialogy.
 *
 * Nepoužívá systémové confirm() a alert(). Důvody dva: na mobilu vypadají
 * cizorodě a v některých prostředích (náhled na claude.ai) je prohlížeč
 * vůbec nepustí — tlačítko by pak mlčky nic neudělalo.
 */
(function (App) {
  'use strict';

  function postav(text, tlacitka) {
    const kryt = document.createElement('div');
    kryt.className = 'dlg-kryt';
    kryt.innerHTML = `
      <div class="dlg" role="dialog" aria-modal="true">
        <p class="dlg-text"></p>
        <div class="dlg-btns"></div>
      </div>`;
    kryt.querySelector('.dlg-text').textContent = text;

    const box = kryt.querySelector('.dlg-btns');
    tlacitka.forEach(function (t) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'btn' + (t.hlavni ? ' primary' : '') + (t.nebezpecne ? ' nebezpecne' : '');
      b.textContent = t.popis;
      b.dataset.vysledek = String(t.vysledek);
      box.appendChild(b);
    });
    return kryt;
  }

  function otevri(text, tlacitka) {
    return new Promise(function (hotovo) {
      const kryt = postav(text, tlacitka);
      document.body.appendChild(kryt);

      function zavri(vysledek) {
        document.removeEventListener('keydown', naKlavesu);
        kryt.remove();
        hotovo(vysledek);
      }
      function naKlavesu(e) {
        if (e.key === 'Escape') zavri(false);
      }

      kryt.querySelectorAll('.dlg-btns button').forEach(function (b) {
        b.addEventListener('click', function () {
          zavri(b.dataset.vysledek === 'true');
        });
      });
      kryt.addEventListener('click', function (e) {
        if (e.target === kryt) zavri(false);
      });
      document.addEventListener('keydown', naKlavesu);

      const prvni = kryt.querySelector('.dlg-btns button');
      if (prvni) prvni.focus();
    });
  }

  /** Ano/ne. Vrací Promise<boolean>. */
  function potvrd(text, popisAno, nebezpecne) {
    return otevri(text, [
      { popis: 'Zrušit', vysledek: false },
      { popis: popisAno || 'Pokračovat', vysledek: true, hlavni: true, nebezpecne: !!nebezpecne }
    ]);
  }

  /** Jen oznámení s jedním tlačítkem. */
  function zprava(text) {
    return otevri(text, [{ popis: 'Rozumím', vysledek: true, hlavni: true }]);
  }

  App.dialog = { potvrd: potvrd, zprava: zprava };
})(window.App = window.App || {});

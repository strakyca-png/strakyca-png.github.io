/* Uložení zákazníci.
 *
 * Náhrada ARESu pro místa bez signálu: stálého odběratele si uložíte
 * jednou a pak se vyplní jedním klepnutím i offline.
 */
(function (App) {
  'use strict';

  const P = App.penize;
  let vyplnit = function () {};

  function init(naVyber) { vyplnit = naVyber || function () {}; }

  function vykresli() {
    const box = document.getElementById('zakaznici');
    const seznam = App.ulozeni.zakaznici();
    box.innerHTML = '';
    if (!seznam.length) {
      box.innerHTML = '<p class="note">Uložení zákazníci se objeví zde a vyplní se jedním klepnutím — i bez signálu.</p>';
      return;
    }
    seznam.forEach(function (z, i) {
      const c = document.createElement('span');
      c.className = 'chip';
      c.innerHTML = `<button class="pick" type="button" data-p="${i}">${P.esc(z.jmeno)}</button>
                     <button class="del" type="button" data-d="${i}" title="Odebrat">&times;</button>`;
      box.appendChild(c);
    });
    box.querySelectorAll('.pick').forEach(function (b) {
      b.addEventListener('click', function () {
        vyplnit(App.ulozeni.zakaznici()[+b.dataset.p]);
      });
    });
    box.querySelectorAll('.del').forEach(function (b) {
      b.addEventListener('click', async function () {
        const seznam = App.ulozeni.zakaznici();
        const jmeno = seznam[+b.dataset.d] ? seznam[+b.dataset.d].jmeno : '';
        if (!await App.dialog.potvrd('Odebrat zákazníka „' + jmeno + '" z uložených?', 'Odebrat', true)) return;
        seznam.splice(+b.dataset.d, 1);
        App.ulozeni.ulozZakazniky(seznam);
        vykresli();
      });
    });
  }

  /** Uloží nebo přepíše zákazníka podle jména. Vrací hlášku pro uživatele. */
  function uloz(jmeno, adresa, ico) {
    jmeno = String(jmeno).trim();
    if (!jmeno) return { ok: false, zprava: 'Nejdřív vyplňte jméno.' };
    const seznam = App.ulozeni.zakaznici();
    const zaznam = { jmeno: jmeno, adresa: String(adresa).trim(), ico: String(ico).trim() };
    const i = seznam.findIndex(function (x) {
      return x.jmeno.toLowerCase() === jmeno.toLowerCase();
    });
    if (i >= 0) seznam[i] = zaznam; else seznam.unshift(zaznam);
    if (!App.ulozeni.ulozZakazniky(seznam)) {
      return { ok: false, zprava: App.ulozeni.chyba() };
    }
    vykresli();
    return { ok: true, zprava: 'Zákazník uložen.' };
  }

  App.zakaznici = { init: init, vykresli: vykresli, uloz: uloz };
})(window.App = window.App || {});

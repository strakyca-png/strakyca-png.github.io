/* Položky faktury a ceník častých položek.
 *
 * Ceník je to, co na place ušetří nejvíc času: uložené „prkno smrk",
 * „řezání", „fošna" i s jednotkou a cenou, přidané jedním klepnutím.
 */
(function (App) {
  'use strict';

  const P = App.penize;
  const MJ = ['ks', 'm', 'm2', 'm3', 'bm', 'hod', 'kg', 'paleta'];

  let doklad = null;
  let zmenilo = function () {};

  function init(aktualni, pozmenilo) {
    doklad = aktualni;
    zmenilo = pozmenilo || function () {};
  }

  function nastavDoklad(aktualni) { doklad = aktualni; }

  /* ---------- řádky položek ---------- */

  function vykresli() {
    const box = document.getElementById('polozky');
    box.innerHTML = '';

    doklad.polozky.forEach(function (p, i) {
      const d = document.createElement('div');
      d.className = 'item';
      d.innerHTML = `
        <div class="head">
          <span class="sfield">
            <input value="${P.esc(p.popis)}" placeholder="Popis — např. Prkno smrk 25×150×4000"
                   data-i="${i}" data-f="popis">
            <button class="mic" type="button" title="Nadiktovat popis" aria-label="Nadiktovat popis">🎤</button>
          </span>
          <button class="x" type="button" title="Smazat položku" data-del="${i}">&times;</button>
        </div>
        <div class="grid">
          <div><label>Množství</label>
            <input inputmode="decimal" value="${P.esc(p.mnozstvi)}" data-i="${i}" data-f="mnozstvi"></div>
          <div><label>MJ</label>
            <input list="mj-volby" value="${P.esc(p.mj)}" data-i="${i}" data-f="mj"></div>
          <div><label>Cena za MJ</label>
            <input inputmode="decimal" value="${P.esc(p.cena)}" data-i="${i}" data-f="cena"></div>
        </div>
        <div class="sum" id="sum-${i}">${P.esc(soucetRadku(p))}</div>
        <div class="btns">
          <button class="btn small ghost" type="button" data-uloz="${i}">Uložit do ceníku</button>
        </div>`;
      box.appendChild(d);
    });

    box.querySelectorAll('input[data-i]').forEach(function (inp) {
      inp.addEventListener('input', function (e) {
        const i = +e.target.dataset.i, f = e.target.dataset.f;
        doklad.polozky[i][f] = e.target.value;
        const sum = document.getElementById('sum-' + i);
        if (sum) sum.textContent = soucetRadku(doklad.polozky[i]);
        zmenilo();
      });
    });
    box.querySelectorAll('button[data-del]').forEach(function (b) {
      b.addEventListener('click', function () { smaz(+b.dataset.del); });
    });
    box.querySelectorAll('button[data-uloz]').forEach(function (b) {
      b.addEventListener('click', function () { doCeniku(doklad.polozky[+b.dataset.uloz]); });
    });
    box.querySelectorAll('.item .mic').forEach(function (b) {
      App.hlas.pripoj(b, b.previousElementSibling);
    });
  }

  function soucetRadku(p) {
    return P.kc(P.radekCelkem(p.mnozstvi, P.naHalere(p.cena)));
  }

  function pridej(predloha) {
    doklad.polozky.push(predloha || App.faktura.prazdnaPolozka());
    vykresli();
    zmenilo();
  }

  function smaz(i) {
    if (doklad.polozky.length === 1) {
      doklad.polozky[0] = App.faktura.prazdnaPolozka();
    } else {
      doklad.polozky.splice(i, 1);
    }
    vykresli();
    zmenilo();
  }

  /* ---------- ceník ---------- */

  function doCeniku(p) {
    const popis = String(p.popis).trim();
    if (!popis) { hlaska('Položka nemá popis, není co uložit.', 'err'); return; }
    const cenik = App.ulozeni.cenik();
    const i = cenik.findIndex(function (x) {
      return x.popis.toLowerCase() === popis.toLowerCase();
    });
    const zaznam = { popis: popis, mj: String(p.mj).trim() || 'ks', cena: String(p.cena).trim() };
    if (i >= 0) cenik[i] = zaznam; else cenik.unshift(zaznam);
    App.ulozeni.ulozCenik(cenik);
    vykresliCenik();
    hlaska('Uloženo do ceníku: ' + popis, 'ok');
  }

  function vykresliCenik() {
    const box = document.getElementById('cenik');
    const cenik = App.ulozeni.cenik();
    box.innerHTML = '';
    if (!cenik.length) {
      box.innerHTML = '<p class="note">Ceník je prázdný. U položky klepněte na „Uložit do ceníku" a příště ji přidáte jedním klepnutím.</p>';
      return;
    }
    cenik.forEach(function (z, i) {
      const popisek = z.cena ? P.kc(P.naHalere(z.cena)) + ' / ' + z.mj : z.mj;
      const c = document.createElement('span');
      c.className = 'chip';
      c.innerHTML = `<button class="pick" type="button" data-p="${i}">${P.esc(z.popis)}<small>${P.esc(popisek)}</small></button>
                     <button class="del" type="button" data-d="${i}" title="Odebrat z ceníku">&times;</button>`;
      box.appendChild(c);
    });
    box.querySelectorAll('.pick').forEach(function (b) {
      b.addEventListener('click', function () {
        const z = App.ulozeni.cenik()[+b.dataset.p];
        const posledni = doklad.polozky[doklad.polozky.length - 1];
        const prazdna = posledni && !posledni.popis.trim() && !P.naHalere(posledni.cena);
        const nova = { popis: z.popis, mnozstvi: '1', mj: z.mj, cena: z.cena };
        if (prazdna) { doklad.polozky[doklad.polozky.length - 1] = nova; vykresli(); zmenilo(); }
        else pridej(nova);
      });
    });
    box.querySelectorAll('.del').forEach(function (b) {
      b.addEventListener('click', function () {
        const cenik = App.ulozeni.cenik();
        cenik.splice(+b.dataset.d, 1);
        App.ulozeni.ulozCenik(cenik);
        vykresliCenik();
      });
    });
  }

  function hlaska(text, typ) {
    const e = document.getElementById('cenikStav');
    if (e) { e.textContent = text; e.className = 'note' + (typ ? ' ' + typ : ''); }
  }

  App.polozky = {
    MJ: MJ,
    init: init,
    nastavDoklad: nastavDoklad,
    vykresli: vykresli,
    pridej: pridej,
    vykresliCenik: vykresliCenik
  };
})(window.App = window.App || {});

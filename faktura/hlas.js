/* Diktování.
 *
 * Používá rozpoznávání řeči v prohlížeči. To posílá zvuk na server Googlu,
 * takže bez signálu mlčí — tlačítko to v takovém případě rovnou řekne
 * místo toho, aby se tvářilo, že poslouchá.
 *
 * Mikrofon na systémové klávesnici funguje v této aplikaci také; tahle
 * tlačítka jsou jen zkratka, aby se nemusela otevírat klávesnice.
 */
(function (App) {
  'use strict';

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let bezici = null;
  let tlacitkoBezi = null;

  function dostupne() { return !!SR; }

  function stav(text, trida) {
    const e = document.getElementById('micStav');
    if (e) { e.textContent = text; e.className = trida || ''; }
  }

  function uklid() {
    if (tlacitkoBezi) tlacitkoBezi.classList.remove('rec');
    tlacitkoBezi = null;
    bezici = null;
  }

  const DUVODY = {
    'not-allowed': 'Přístup k mikrofonu je zakázaný. Povolte ho v nastavení stránky.',
    'service-not-allowed': 'Prohlížeč diktování nepovolil.',
    'no-speech': 'Nic jsem neslyšel. Zkuste to znovu.',
    'audio-capture': 'Mikrofon není k dispozici.',
    'network': 'Diktování potřebuje signál — ten teď není. Napište text ručně.',
    'aborted': ''
  };

  /**
   * Spustí diktování do zadaného pole. Druhé klepnutí poslech ukončí.
   * @param {HTMLElement} cil      input nebo textarea
   * @param {HTMLElement} tlacitko tlačítko, které se po dobu poslechu zvýrazní
   */
  function diktuj(cil, tlacitko) {
    if (!SR) {
      stav('Diktování v tomhle prohlížeči nefunguje. Použijte mikrofon na klávesnici.', 'err');
      return;
    }
    if (bezici) {
      try { bezici.stop(); } catch (e) {}
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      stav('Diktování potřebuje signál — ten teď není. Napište text ručně.', 'err');
      return;
    }

    const puvodni = String(cil.value || '').replace(/\s+$/, '');
    const rozpoznavac = new SR();
    bezici = rozpoznavac;
    tlacitkoBezi = tlacitko;
    rozpoznavac.lang = 'cs-CZ';
    rozpoznavac.interimResults = true;
    rozpoznavac.continuous = false;
    rozpoznavac.maxAlternatives = 1;

    rozpoznavac.onstart = function () {
      tlacitko.classList.add('rec');
      stav('Poslouchám… druhým klepnutím ukončíte.', 'rec');
    };

    rozpoznavac.onresult = function (u) {
      let text = '';
      for (let i = 0; i < u.results.length; i++) text += u.results[i][0].transcript;
      text = text.trim();
      if (!text) return;
      const oddelovac = cil.tagName === 'TEXTAREA' ? '\n' : ' ';
      cil.value = puvodni ? puvodni + oddelovac + text : text;
      cil.dispatchEvent(new Event('input', { bubbles: true }));
    };

    rozpoznavac.onerror = function (u) {
      const zprava = DUVODY[u.error];
      stav(zprava === undefined ? 'Diktování selhalo: ' + u.error : zprava, 'err');
      uklid();
    };

    rozpoznavac.onend = function () {
      if (tlacitkoBezi) stav('');
      uklid();
    };

    try {
      rozpoznavac.start();
    } catch (chyba) {
      stav('Diktování se nespustilo: ' + chyba.message, 'err');
      uklid();
    }
  }

  /** Připojí tlačítko mikrofonu k poli; bez podpory ho skryje. */
  function pripoj(tlacitko, cil) {
    if (!SR) { tlacitko.classList.add('skryt'); return; }
    tlacitko.addEventListener('click', function () { diktuj(cil, tlacitko); });
  }

  App.hlas = { dostupne: dostupne, diktuj: diktuj, pripoj: pripoj, stav: stav };
})(window.App = window.App || {});

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const f = $('.pk-form'); if (!f) return;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MIN = 500, MAX = 50000;
  // vánoční poukaz na zadní skla za 3 000 Kč platí jen do 24. 12. 2026
  const akce = Date.now() < new Date('2026-12-25T00:00:00+01:00').getTime();
  if (!akce) $('[data-akce-stitek]')?.remove();

  const pk = $('.pk'), scena = $('.pk-scena'), vlastni = f.elements.vlastni, jezdec = $('.pk-jezdec', f), chyba = $('#pk-ch');
  const o = n => $(`[data-o=${n}]`, pk);
  const cislo = n => n.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0');
  let castka = 3000, ukazana = 3000, anim;

  function prepocti() {
    cancelAnimationFrame(anim);
    const od = ukazana, t0 = performance.now(), el = o('castka');
    if (klid) { el.textContent = cislo(ukazana = castka); return; }
    const krok = t => {
      const p = Math.max(0, Math.min(1, (t - t0) / 350));
      ukazana = Math.round(od + (castka - od) * (1 - (1 - p) ** 3));
      el.textContent = cislo(ukazana);
      if (p < 1) anim = requestAnimationFrame(krok);
    };
    anim = requestAnimationFrame(krok);
  }
  function nastav(n) {
    castka = n; prepocti();
    jezdec.value = Math.min(n, +jezdec.max);
    jezdec.style.setProperty('--p', (jezdec.value - jezdec.min) / (jezdec.max - jezdec.min) * 100 + '%');
    o('nabidka').hidden = !(akce && f.elements.castka.value === '3000');
  }
  const zrusVolbu = () => [...f.elements.castka].forEach(r => r.checked = false);
  const platna = n => Number.isInteger(n) && n >= MIN && n <= MAX;

  f.addEventListener('input', e => {
    const t = e.target;
    if (t.name === 'castka') { vlastni.value = ''; chyba.textContent = ''; nastav(+t.value); }
    else if (t === vlastni) {
      const n = Number(t.value);
      if (platna(n)) { zrusVolbu(); chyba.textContent = ''; nastav(n); }
    }
    else if (t === jezdec) { zrusVolbu(); vlastni.value = t.value; chyba.textContent = ''; nastav(+t.value); }
    else if (t.name === 'vzhled') pk.dataset.var = t.value;
    else if (t.name === 'pro') { const v = t.value.trim(); o('pro').textContent = v ? 'Pro: ' + v : ''; o('pro').hidden = !v; }
    else if (t.name === 'vzkaz') { const v = t.value.trim(); o('vzkaz').textContent = v; o('vzkaz').hidden = !v; }
  });
  const zkontroluj = () => {
    if (vlastni.value && !platna(Number(vlastni.value))) { chyba.textContent = `Částka od ${cislo(MIN)} do ${cislo(MAX)} Kč, celé koruny.`; return false; }
    chyba.textContent = ''; return true;
  };
  vlastni.addEventListener('change', zkontroluj);

  const dlg = $('.pk-dlg');
  f.addEventListener('submit', e => {
    e.preventDefault();
    if (!zkontroluj()) { vlastni.focus(); return; }
    const pro = f.elements.pro.value.trim();
    $('.pk-shrn', dlg).textContent = `${cislo(castka)} Kč${pro ? ', pro: ' + pro : ''}, vzhled ${f.querySelector('[name=vzhled]:checked+span').textContent}`;
    dlg.showModal();
  });
  dlg.addEventListener('click', e => (e.target === dlg || e.target.closest('[data-zavrit]')) && dlg.close());

  // tlačítko tisku patří na mobilu až pod formulář
  const tisk = $('.pk-tisk'), uzky = matchMedia('(max-width:900px) and (min-height:700px)');
  const umisti = () => uzky.matches ? f.after(tisk) : $('.pk-nahled').append(tisk);
  uzky.addEventListener('change', umisti); umisti();
  tisk.addEventListener('click', () => print());

  // náklon a odlesk podle ukazatele
  if (!klid) {
    scena.addEventListener('pointermove', e => {
      const r = scena.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      pk.classList.add('ziva');
      pk.style.setProperty('--mx', x.toFixed(3)); pk.style.setProperty('--my', y.toFixed(3));
      pk.style.setProperty('--ry', ((x - .5) * 13).toFixed(2) + 'deg'); pk.style.setProperty('--rx', ((.5 - y) * 13).toFixed(2) + 'deg');
    });
    const pust = () => { pk.classList.remove('ziva'); pk.style.setProperty('--rx', '0deg'); pk.style.setProperty('--ry', '0deg'); };
    scena.addEventListener('pointerleave', pust); scena.addEventListener('pointercancel', pust);
    // bez myši: odlesk se hýbe se scrollem
    addEventListener('scroll', () => !pk.classList.contains('ziva') && pk.style.setProperty('--mx', ((scrollY / 500) % 1).toFixed(3)), { passive: true });
  }
  nastav(3000);
})();

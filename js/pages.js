(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('cs-CZ');

  // plynulé přepočítání čísla
  const behy = new WeakMap();
  const pocitej = (el, od, na, vypis = fmt, ms = 900) => {
    cancelAnimationFrame(behy.get(el));
    if (klid) { el.textContent = vypis(na); return; }
    const t0 = performance.now();
    const krok = t => {
      const k = Math.min(1, Math.max(0, (t - t0) / ms)), e = 1 - Math.pow(1 - k, 3);
      el.textContent = vypis(od + (na - od) * e);
      if (k < 1) behy.set(el, requestAnimationFrame(krok));
    };
    behy.set(el, requestAnimationFrame(krok));
  };
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); pocitej(e.target, 0, +e.target.dataset.cil, fmt, 1400); } }));
  if (!klid) $$('[data-cil]').forEach(e => io.observe(e));

  // ceník tónování: přepínač fólie
  $$('.prepni input').forEach(i => i.addEventListener('change', () => {
    const f = i.value;
    $$('.t-karta').forEach(k => {
      const v = k.dataset[f];
      k.hidden = !v; if (!v) return;
      k.classList.add('on');
      const el = $('.t-cena', k), cile = v.split('/').map(Number);
      const stare = k.dataset[f === 'hp' ? 'irx' : 'hp'].split('/').map(Number);
      el.classList.toggle('dve', cile.length > 1);
      pocitej(el, 0, 1, p => cile.map((c, n) => { const od = stare[Math.min(n, stare.length - 1)] || 0; return fmt(Math.round((od + (c - od) * p) / 100) * 100); }).join(' / ') + '\u00a0Kč', 700);
      $('a', k).href = 'rezervace.html?sluzba=' + encodeURIComponent(f === 'hp' ? 'Tónování SunTek HP' : 'Tónování LLumar IRX');
    });
    $$('.jen-hp').forEach(e => e.hidden = f !== 'hp');
    $$('.jen-irx').forEach(e => e.hidden = f !== 'irx');
  }));

  // odstíny
  $$('.o-volby input').forEach(i => i.addEventListener('change', () => {
    const h = i.dataset.h.split(',').map(Number);
    $$('.o-sklo').forEach(s => s.style.fillOpacity = Math.min(.94, 1 - h[0] / 100));
    $$('[data-budik]').forEach(b => {
      const v = h[+b.dataset.budik], c = $('[data-cil]', b);
      pocitej(c, +c.textContent || 0, v, fmt, 600);
      c.dataset.cil = v;
      $('.hodnota', b).style.setProperty('--v', v);
    });
  }));

  // výběr dílů
  const v = $('[data-vyber]');
  if (v) {
    const vypis = () => {
      const vyb = $$('.cipy input:checked', v);
      $$('.dil', v).forEach(d => d.classList.toggle('on', vyb.some(i => i.value === d.dataset.dil)));
      v.style.setProperty('--barva', $('input[name=barva]:checked', v).value);
      v.classList.toggle('mat', /^Mat/.test($('input[name=barva]:checked', v).getAttribute('aria-label')));
      const q = new URLSearchParams({ sluzba: v.dataset.sluzba });
      if (vyb.length) q.set('pozn', 'Díly: ' + vyb.map(i => i.dataset.n).join(', ') + '. Povrch: ' + $('input[name=barva]:checked', v).getAttribute('aria-label'));
      $('[data-poptat]', v).href = 'rezervace.html?' + q;
    };
    v.addEventListener('change', vypis); vypis();
  }

  // rozsah ochranné fólie
  const r = $('[data-rozsah]');
  if (r) {
    const vypis = () => $$('.dil', r).forEach(d => d.classList.toggle('on', d.dataset.dil === $('input:checked', r).value));
    r.addEventListener('change', vypis); vypis();
  }

  // zahřátí škrábanců
  const h = $('[data-hojit]');
  if (h) {
    const pole = $('.hojeni'), text = $('span', h);
    const prepni = on => { pole.classList.toggle('teplo', on); h.setAttribute('aria-pressed', on); text.textContent = on ? 'Poškrábat znovu' : 'Zahřát'; };
    h.addEventListener('click', () => prepni(!pole.classList.contains('teplo')));
  }

  // okna budov
  const o = $('[data-okno]');
  if (o) o.addEventListener('change', e => o.dataset.okno = e.target.value);

  // jemná paralaxa fotek
  const par = $$('[data-par]');
  if (par.length && !klid) {
    let ceka = false;
    const posun = () => {
      ceka = false;
      par.forEach(img => {
        const box = img.parentElement.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight) return;
        const d = img.closest('.p-hero') ? -box.top : (innerHeight / 2 - box.top - box.height / 2) * -1;
        img.style.setProperty('--par', (d * +img.dataset.par).toFixed(1) + 'px');
      });
    };
    addEventListener('scroll', () => { if (!ceka) { ceka = true; requestAnimationFrame(posun); } }, { passive: true });
    posun();
  }
})();

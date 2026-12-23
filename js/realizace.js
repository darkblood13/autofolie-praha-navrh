(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const cf = $('.cf'); if (!cf) return;
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scena = $('.cf-scena', cf), karty = $$('.cf-k', cf), nahledy = $('.cf-nahledy', cf), popis = $('.cf-popis', cf), amb = $('.cf-amb img', cf);
  const n = karty.length; if (!n) return;
  let i = 0, auto = !klid, videt = true, x0 = null, tazeno = false;

  // na dotyku zůstává „hover“ viset, proto se po doteku jen chvíli počká a karusel jede dál
  const dotyk = matchMedia('(hover: none)').matches;
  let dotek = 0;
  if (dotyk) ['pointerdown', 'touchend', 'click'].forEach(t => cf.addEventListener(t, () => dotek = Date.now(), { passive: true }));

  function ukaz(j) {
    i = (j + n) % n;
    karty.forEach((k, x) => {
      let d = ((x - i) % n + n) % n; if (d > n / 2) d -= n;
      const a = Math.abs(d), pred = +k.style.getPropertyValue('--d') || 0;
      // karta, která přeskakuje z jednoho konce na druhý, nesmí přeletět přes scénu
      k.style.transition = Math.abs(pred - d) > n / 2 ? 'none' : '';
      k.style.setProperty('--d', d); k.style.setProperty('--a', Math.min(a, 3)); k.style.setProperty('--s', Math.sign(d));
      k.classList.toggle('on', !d); k.classList.toggle('pryc', a > 2);
      if (d) delete k.dataset.velka; else k.dataset.velka = k.dataset.src;
      k.setAttribute('aria-hidden', !!d);
    });
    $('h2', popis).textContent = karty[i].dataset.auto; $('p', popis).textContent = karty[i].dataset.folie;
    popis.classList.remove('zmena'); popis.offsetWidth; popis.classList.add('zmena');
    amb.src = $('img', karty[i]).getAttribute('src');
    $$('button', nahledy).forEach((b, x) => b.setAttribute('aria-current', x === i));
    const b = nahledy.children[i];
    nahledy.scrollTo({ left: b.offsetLeft - nahledy.offsetLeft - (nahledy.clientWidth - b.clientWidth) / 2, behavior: klid ? 'auto' : 'smooth' });
  }
  const rucne = j => { auto = dotyk && !klid; popis.setAttribute('aria-live', 'polite'); ukaz(j); };

  $$('.cf-sip', cf).forEach(b => b.addEventListener('click', () => rucne(i + +b.dataset.k)));
  nahledy.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) rucne(+b.dataset.i); });
  cf.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); rucne(i - 1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); rucne(i + 1); }
    else if ((e.key === 'Enter' || e.key === ' ') && e.target === scena) { e.preventDefault(); auto = false; karty[i].click(); }
  });
  scena.addEventListener('pointerdown', e => { x0 = e.clientX; tazeno = false; auto = dotyk && !klid; });
  addEventListener('pointerup', e => {
    if (x0 === null) return;
    const d = e.clientX - x0; x0 = null;
    if (Math.abs(d) > 40) { tazeno = true; rucne(i + (d < 0 ? 1 : -1) * Math.min(3, Math.ceil(Math.abs(d) / 300))); }
  });
  addEventListener('pointercancel', () => x0 = null);
  // klik na boční kartu ji jen přisune; velkou fotku otevírá až prostřední (base.js)
  scena.addEventListener('click', e => {
    const k = e.target.closest('.cf-k');
    if (tazeno) { e.stopPropagation(); tazeno = false; return; }
    if (k && !k.classList.contains('on')) { e.stopPropagation(); rucne(karty.indexOf(k)); }
  });

  new IntersectionObserver(e => videt = e[0].isIntersecting).observe(scena);
  popis.setAttribute('aria-live', 'off');
  setInterval(() => auto && videt && !document.hidden && !document.querySelector('dialog.lb[open]') && (dotyk ? Date.now() - dotek > 4000 : !cf.matches(':hover,:focus-within')) && ukaz(i + 1), 3800);
  ukaz(0);
})();

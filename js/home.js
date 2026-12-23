(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const klid = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const kc = n => n.toLocaleString('cs-CZ').replace(/\s/g, '\u00a0') + '\u00a0Kč';

  const hero = $('.hero');
  if (hero && !klid) addEventListener('scroll', () => scrollY < innerHeight && hero.style.setProperty('--sy', scrollY), { passive: true });

  // ---------- kalkulačka ----------
  const k = $('.kalk');
  if (k) {
    const M = JSON.parse($('#makety').textContent), svg = $('.auto', k);
    const CENY = { hatchback: [4200, 7500], liftback: [4700, 9000], sedan: [4700, 10500], combi: [4900, 10900], suv: [4700, 9000], coupe: [4700, 7500], '7mistne': [5200, 11900], offroad: [5200, 11900], dodavka: [[5700, 6200], 12900] };
    const PRIPL = { hp: { predni: 1300, pruh: 1000 }, irx: { predni: 3000, pruh: 1500 } };
    const KRYTI = { 50: .34, 35: .52, 20: .7, 15: .8, 5: .93 };
    const stav = () => { const f = new FormData(k); return { auto: f.get('auto'), odstin: +f.get('odstin'), folie: f.get('folie'), predni: f.has('predni'), pruh: f.has('pruh') }; };
    let ukazane = '';
    const sklo = (ps, c) => (ps || []).map(p => `<polygon class="sklo ${c}" points="${p}" fill-opacity="0"/>`).join('');
    function vypis() {
      const v = stav(), m = M[v.auto], p = PRIPL[v.folie];
      if (m && ukazane !== v.auto) {
        ukazane = v.auto;
        svg.setAttribute('viewBox', `0 0 ${m.w} ${m.h}`);
        svg.innerHTML = `<g class="telo"><image href="img/makety/${v.auto}.webp" width="${m.w}" height="${m.h}"/>${sklo(m.rear, 'z')}${sklo(m.front, 'p')}</g>`;
        svg.getBoundingClientRect();
      }
      $$('.sklo.z', svg).forEach(e => e.setAttribute('fill-opacity', KRYTI[v.odstin]));
      $$('.sklo.p', svg).forEach(e => e.setAttribute('fill-opacity', v.predni ? .3 : 0));
      $('.propust strong', k).textContent = v.odstin + ' %';
      const c = [].concat(CENY[v.auto][v.folie === 'hp' ? 0 : 1]).map(x => x + (v.predni ? p.predni : 0) + (v.pruh ? p.pruh : 0));
      const el = $('.cena strong', k);
      el.textContent = c.length > 1 ? c[0].toLocaleString('cs-CZ') + ' – ' + kc(c[1]) : kc(c[0]);
      el.classList.toggle('rozsah', c.length > 1);
      if (!klid) el.animate([{ transform: 'translateY(8px)', opacity: .4 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.16,1,.3,1)' });
      $('[data-c=predni]', k).textContent = '+ ' + kc(p.predni); $('[data-c=pruh]', k).textContent = '+ ' + kc(p.pruh);
      const q = new URLSearchParams({ sluzba: v.folie === 'hp' ? 'Tónování SunTek HP' : 'Tónování LLumar IRX' });
      $('.soucet [data-rez]', k).href = 'rezervace.html?' + q;
    }
    k.addEventListener('change', vypis);
    k.addEventListener('submit', e => e.preventDefault());
    vypis();
  }

  // ---------- karusel: dva pásy proti sobě (samy jedou, scrollem a tažením se zrychlí) ----------
  const kar = $('.karusel');
  if (kar) {
    const pasy = $$('.pas', kar).map(p => { const d = p.firstElementChild; const n = d.children.length; d.innerHTML += d.innerHTML + d.innerHTML; return { d, n, smer: +p.dataset.smer }; });
    let posun = 0, rychlost = 0, tah = null, x0 = 0, ujeto = 0, videt = false, minule = scrollY, t0 = performance.now();
    new IntersectionObserver(e => videt = e[0].isIntersecting).observe(kar);
    const nakresli = () => pasy.forEach(p => {
      if (!p.n) return; const sirka = p.d.children[p.n].offsetLeft - p.d.children[0].offsetLeft; if (!sirka) return;
      const x = ((posun * -p.smer) % sirka + sirka) % sirka; p.d.style.transform = `translate3d(${-x - 0}px,0,0)`;
    });
    (function krok(t) {
      const dt = Math.min(50, t - t0); t0 = t;
      if (videt && tah === null) { posun += (klid ? 0 : dt * .035) + rychlost; rychlost *= .93; }
      if (videt) nakresli();
      requestAnimationFrame(krok);
    })(t0);
    addEventListener('scroll', () => { if (videt && !klid) posun += (scrollY - minule) * .5; minule = scrollY; }, { passive: true });
    kar.addEventListener('pointerdown', e => { tah = x0 = e.clientX; ujeto = 0; rychlost = 0; $$('.kar', kar).forEach(b => delete b.dataset.tazeno); });
    addEventListener('pointermove', e => {
      if (tah === null) return; const d = e.clientX - tah; tah = e.clientX; posun -= d; rychlost = -d; ujeto = Math.max(ujeto, Math.abs(e.clientX - x0));
      if (ujeto > 8) { kar.classList.add('tahne'); $$('.kar', kar).forEach(b => b.dataset.tazeno = 1); }
      nakresli();
    });
    const pust = () => { tah = null; kar.classList.remove('tahne'); setTimeout(() => $$('.kar', kar).forEach(b => delete b.dataset.tazeno), 50); };
    addEventListener('pointerup', pust); addEventListener('pointercancel', pust);
  }
})();

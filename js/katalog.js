(() => {
  const kat = document.querySelector('.kat');
  if (!kat) return;
  const $ = (s, r = kat) => r.querySelector(s), $$ = (s, r = kat) => [...r.querySelectorAll(s)];
  const kv = $('.kv'), vzorek = $('.kv-vzorek', kv);
  const vse = $$('.sw'), pole = $('input[type=search]'), stav = $('.kat-stav [role=status]');
  const bez = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ß/g, 'ss');
  const texty = new Map(vse.map(b => [b, bez(`${b.dataset.n} ${b.dataset.k} ${b.dataset.pn} ${b.dataset.serie}`)]));
  let povrch = '', ton = '', vybrana = vse.find(b => b.getAttribute('aria-pressed') === 'true');

  // jedna dlaždice v pořadí tabulátoru, dál se chodí šipkami
  const roving = b => vse.forEach(x => x.tabIndex = x === b ? 0 : -1);
  const stisk = (skupina, atribut, hodnota) => skupina && $$(`[${atribut}]`, skupina).forEach(b => b.setAttribute('aria-pressed', b.getAttribute(atribut) === hodnota));
  function ukaz(b, efekt) {
    const d = b.dataset;
    vybrana.setAttribute('aria-pressed', 'false'); b.setAttribute('aria-pressed', 'true'); vybrana = b;
    roving(b);
    kv.className = `kv p-${d.p}`;
    let img = $('img', vzorek);
    if (d.i) { if (!img) img = vzorek.appendChild(document.createElement('img')); img.alt = ''; img.src = d.i; }
    $('.kv-kod', kv).textContent = d.k;
    $('h2', kv).textContent = d.n;
    $('.kv-povrch', kv).textContent = d.pn;
    $('.kv-serie', kv).textContent = d.serie;
    const stitky = $('.kv-stitky', kv);
    stitky.querySelector('.chybi')?.parentElement.remove();
    if ('overit' in d) stitky.insertAdjacentHTML('beforeend', '<li><span class="chybi">[DOPLNIT] ověřit kód</span></li>');
    const foto = $('.kv-foto', kv);
    foto.hidden = !d.a;
    if (d.a) { $('img', foto).src = d.a; $('img', foto).alt = d.at; $('b', foto).textContent = d.at; }
    $('.kv-cta a', kv).href = 'rezervace.html?sluzba=Celopolep&barva=' + encodeURIComponent(`${kat.dataset.znacka} ${d.k} ${d.n}`);
    if (efekt) vzorek.animate([{ opacity: .4 }, { opacity: 1 }], { duration: 350 });
  }

  function filtruj() {
    const q = bez(pole.value.trim()).split(/\s+/);
    let n = 0, prvni;
    for (const b of vse) {
      const ok = (!povrch || b.dataset.p === povrch) && (!ton || b.dataset.b === ton) && q.every(w => texty.get(b).includes(w));
      b.parentElement.hidden = !ok;
      if (ok) { n++; prvni ||= b; }
    }
    stav.innerHTML = `<b>${n}</b> ${n === 1 ? 'odstín' : n > 1 && n < 5 ? 'odstíny' : 'odstínů'}`;
    $('.kat-nic').hidden = n > 0;
    if (prvni) {
      if (vybrana.parentElement.hidden) ukaz(prvni, true);
      roving(vybrana);
    }
  }

  kat.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.matches('.sw')) ukaz(b, true);
    else if ('povrch' in b.dataset) { povrch = b.dataset.povrch; stisk($('.chipy'), 'data-povrch', povrch); filtruj(); }
    else if (b.dataset.ton) { ton = ton === b.dataset.ton ? '' : b.dataset.ton; stisk($('.spektrum'), 'data-ton', ton); filtruj(); }
    else if (b.matches('.kat-reset')) {
      povrch = ton = ''; pole.value = '';
      stisk($('.chipy'), 'data-povrch', ''); stisk($('.spektrum'), 'data-ton', '');
      filtruj();
    }
  });
  pole.addEventListener('input', filtruj);

  $('.mriz').addEventListener('keydown', e => {
    const videt = vse.filter(b => !b.parentElement.hidden), i = videt.indexOf(e.target);
    if (i < 0) return;
    const sloupcu = videt.filter(b => b.parentElement.offsetTop === videt[0].parentElement.offsetTop).length;
    const j = { ArrowLeft: i - 1, ArrowRight: i + 1, ArrowUp: i - sloupcu, ArrowDown: i + sloupcu, Home: 0, End: videt.length - 1 }[e.key];
    if (j === undefined) return;
    e.preventDefault();
    const cil = videt[Math.max(0, Math.min(videt.length - 1, j))];
    cil.focus(); ukaz(cil, true);
  });

})();

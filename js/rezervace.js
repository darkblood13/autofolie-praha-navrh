(() => {
  // URL webové aplikace z backend/google-kalendar.gs (postup v backend/NAVOD.md). Prázdné = ukázkový režim.
  const ENDPOINT = '';

  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const f = $('.rz-f'); if (!f) return;
  const TELH = 'tel:+420777761523', TEL = '777\u00a0761\u00a0523';
  const DNU = 120; // jak daleko dopředu, stejně jako MAX_DNI ve skriptu
  const MESICE = ['leden', 'únor', 'březen', 'duben', 'květen', 'červen', 'červenec', 'srpen', 'září', 'říjen', 'listopad', 'prosinec'];
  const DNY = ['neděle', 'pondělí', 'úterý', 'středa', 'čtvrtek', 'pátek', 'sobota'];
  const MESICE2 = ['ledna', 'února', 'března', 'dubna', 'května', 'června', 'července', 'srpna', 'září', 'října', 'listopadu', 'prosince'];

  // „teď“ v Praze, ať se minulé hodiny nenabízejí ani z jiného časového pásma
  const praha = () => {
    const c = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map(p => [p.type, p.value]));
    return { den: `${c.year}-${c.month}-${c.day}`, hod: +c.hour };
  };
  const d2 = n => String(n).padStart(2, '0');
  const iso = d => `${d.getFullYear()}-${d2(d.getMonth() + 1)}-${d2(d.getDate())}`;
  const datum = s => { const [r, m, d] = s.split('-').map(Number); return new Date(r, m - 1, d); };
  const slovy = s => { const d = datum(s); return `${DNY[d.getDay()]} ${d.getDate()}. ${MESICE2[d.getMonth()]} ${d.getFullYear()}`; };

  const dnes = praha().den;
  const posledni = (() => { const d = datum(dnes); d.setDate(d.getDate() + DNU); return iso(d); })();
  const obsazene = new Set(), nactene = new Set();

  const hodinyDne = s => { const w = datum(s).getDay(); if (!w) return []; const a = []; for (let h = w === 6 ? 10 : 9; h <= 17; h++) a.push(h); return a; };
  const volna = (s, h) => { const t = praha(); return !(s === t.den && h <= t.hod) && !obsazene.has(`${s}T${d2(h)}:00`); };
  const lze = s => s >= dnes && s <= posledni && hodinyDne(s).some(h => volna(s, h));

  let vybran = '', fokus = dnes;
  for (let i = 0; i < 14 && !lze(fokus); i++) { const d = datum(fokus); d.setDate(d.getDate() + 1); fokus = iso(d); }
  let mesic = fokus.slice(0, 7);

  const mriz = $('.kal-mriz', f);
  function kalendar(zaostrit) {
    const [r, m] = mesic.split('-').map(Number), prvni = new Date(r, m - 1, 1), dni = new Date(r, m, 0).getDate();
    $('#kal-mesic').textContent = `${MESICE[m - 1]} ${r}`;
    if (fokus.slice(0, 7) !== mesic) fokus = mesic + '-01' < dnes ? dnes : mesic + '-01';
    let h = '<span></span>'.repeat((prvni.getDay() + 6) % 7);
    for (let d = 1; d <= dni; d++) {
      const s = `${mesic}-${d2(d)}`, ok = lze(s);
      h += `<button type="button" data-d="${s}" tabindex="${s === fokus ? 0 : -1}" class="${s === dnes ? 'dnes' : ''}" aria-pressed="${s === vybran}" aria-disabled="${!ok}" aria-label="${slovy(s)}${ok ? '' : ', nelze vybrat'}">${d}</button>`;
    }
    mriz.innerHTML = h;
    $('[data-m="-1"]', f).disabled = mesic <= dnes.slice(0, 7);
    $('[data-m="1"]', f).disabled = mesic >= posledni.slice(0, 7);
    if (zaostrit) $(`[data-d="${fokus}"]`, mriz)?.focus();
    nacti(mesic);
  }
  function posunMesic(o) {
    const [r, m] = mesic.split('-').map(Number), d = new Date(r, m - 1 + o, 1), novy = iso(d).slice(0, 7);
    if (novy < dnes.slice(0, 7) || novy > posledni.slice(0, 7)) return false;
    mesic = novy; mriz.style.setProperty('--smer', o);
    mriz.style.animation = 'none'; mriz.offsetWidth; mriz.style.animation = '';
    return true;
  }

  const box = $('.hodiny-v', f);
  function casy() {
    if (!vybran) return;
    const drive = f.elements.cas ? new FormData(f).get('cas') : null;
    box.innerHTML = `<div class="mriz" role="radiogroup" aria-label="Hodiny, ${slovy(vybran)}">${hodinyDne(vybran).map((h, i) => {
      const ok = volna(vybran, h), v = `${d2(h)}:00`;
      return `<label style="--i:${i}"><input type="radio" name="cas" value="${v}"${ok ? '' : ' disabled'}${ok && v === drive ? ' checked' : ''}><span>${h}:00</span></label>`;
    }).join('')}</div>`;
    souhrn();
  }

  async function nacti(m, znovu) {
    if (!ENDPOINT || (nactene.has(m) && !znovu)) return;
    nactene.add(m);
    const [r, mm] = m.split('-').map(Number);
    try {
      const odp = await (await fetch(`${ENDPOINT}?from=${m}-01&to=${m}-${d2(new Date(r, mm, 0).getDate())}`)).json();
      if (!odp.ok) throw 0;
      [...obsazene].filter(x => x.startsWith(m)).forEach(x => obsazene.delete(x));
      odp.busy.forEach(x => obsazene.add(x));
      if (m === mesic) kalendar(mriz.contains(document.activeElement));
      casy();
    } catch {
      nactene.delete(m);
      $('[data-ch=termin]', f).textContent = 'Obsazenost se nenačetla. Termín si ověřte telefonem.';
    }
  }

  function souhrn() {
    const v = new FormData(f), s = n => $(`[data-s=${n}]`, f);
    s('den').textContent = vybran ? slovy(vybran) : 'Vyberte den';
    s('cas').textContent = v.get('cas') || '--:00';
    s('sluzba').textContent = v.get('sluzba');
    s('auto').textContent = v.get('auto').trim() || '–';
    s('kontakt').textContent = [v.get('jmeno').trim(), v.get('telefon').trim()].filter(Boolean).join(', ') || '–';
  }

  // na telefonu jde vždy vidět jen jeden krok, po výběru se posune sám
  const uzky = matchMedia('(max-width:760px)');
  const postup = $('.rz-postup', f), KROKY = ['Den', 'Hodina', 'Služba', 'Auto a kontakt'];
  let krok = 1;
  function naKrok(n, historie = true) {
    if (!uzky.matches) return;
    const vpred = n > krok; krok = n; f.dataset.krok = n;
    $('p', postup).textContent = `${n} ze 4: ${KROKY[n - 1]}`;
    $('i', postup).style.setProperty('--p', n / 4);
    $('.rz-krok-zpet', postup).style.visibility = n > 1 ? '' : 'hidden';
    f.classList.remove('vpred', 'vzad'); f.offsetWidth; f.classList.add(vpred ? 'vpred' : 'vzad');
    scrollTo({ top: 0, behavior: 'instant' });
    if (historie) history.pushState({ krok: n }, '');
  }
  function rozlozeni() {
    const ano = uzky.matches;
    postup.hidden = !ano; f.classList.toggle('po-krocich', ano);
    if (ano) { history.replaceState({ krok: 1 }, ''); krok = 1; naKrok(1, false); }
  }
  uzky.addEventListener('change', rozlozeni);
  addEventListener('popstate', e => e.state?.krok && !f.hidden && naKrok(e.state.krok, false));
  $('.rz-krok-zpet', postup).addEventListener('click', () => history.back());
  // po klepnutí na volbu se jde dál; šipky na klávesnici volbu jen přepnou
  let klavesnice = false;
  f.addEventListener('keydown', () => klavesnice = true, true);
  f.addEventListener('pointerdown', () => klavesnice = false, true);
  const poVolbe = (blok, dal) => $(blok).addEventListener('click', e => {
    if (e.target.matches('input[type=radio]') && !klavesnice) setTimeout(() => naKrok(dal), 150);
  });
  poVolbe('#k-cas', 3); poVolbe('#k-sluzba', 4);
  $('.rz-dal', f).addEventListener('click', () => naKrok(4));

  mriz.addEventListener('click', e => {
    const b = e.target.closest('[data-d]'); if (!b || b.getAttribute('aria-disabled') === 'true') return;
    vybran = fokus = b.dataset.d; kalendar(true); $('[data-ch=termin]', f).textContent = ''; casy();
    if (uzky.matches) naKrok(2);
    else if (matchMedia('(max-width:1180px)').matches) $('#k-cas').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  });
  mriz.addEventListener('keydown', e => {
    const kroky = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    let d = datum(fokus);
    if (e.key in kroky) d.setDate(d.getDate() + kroky[e.key]);
    else if (e.key === 'Home') d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    else if (e.key === 'End') d.setDate(d.getDate() + (7 - d.getDay()) % 7);
    else if (e.key === 'PageUp' || e.key === 'PageDown') { const o = e.key === 'PageUp' ? -1 : 1, den = d.getDate(); d = new Date(d.getFullYear(), d.getMonth() + o, 1); d.setDate(Math.min(den, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
    else return;
    e.preventDefault();
    const s = iso(d); if (s < dnes || s > posledni) return;
    const o = (d.getFullYear() * 12 + d.getMonth()) - (+mesic.slice(0, 4) * 12 + +mesic.slice(5) - 1);
    if (o) posunMesic(o);
    fokus = s; kalendar(true);
  });
  $$('[data-m]', f).forEach(b => b.addEventListener('click', () => posunMesic(+b.dataset.m) && kalendar()));

  const zkontroluj = el => {
    const v = el.value.trim();
    let t = '';
    if (!v) t = { auto: 'Napište značku a model.', jmeno: 'Napište jméno.', telefon: 'Napište telefon.' }[el.name];
    else if (el.name === 'telefon' && !/^\+?[\d\s()-]{9,}$/.test(v)) t = 'Telefon má aspoň 9 číslic.';
    else if (el.name === 'telefon' && v.replace(/\D/g, '').length < 9) t = 'Telefon má aspoň 9 číslic.';
    $('#rz-ch-' + el.name).textContent = t; el.setAttribute('aria-invalid', !!t);
    return !t;
  };
  f.addEventListener('input', e => { souhrn(); if (e.target.getAttribute('aria-invalid') === 'true') zkontroluj(e.target); });
  f.addEventListener('change', e => { souhrn(); if (e.target.name === 'cas') $('[data-ch=termin]', f).textContent = ''; });

  // služba z adresy (?sluzba=)
  const par = new URLSearchParams(location.search);
  // ?sluzba= a upřesnění z katalogu (?barva=) nebo výběru dílů (?pozn=)
  const q = [par.get('sluzba'), par.get('barva') || (par.get('pozn') || '').replace(/^Díly:\s*/, '')].map(x => (x || '').trim()).filter(Boolean).join(': ').slice(0, 60);
  if (q) {
    let r = $$('[name=sluzba]', f).find(x => x.value.toLowerCase() === q.toLowerCase());
    if (!r) {
      const l = document.createElement('label'), s = document.createElement('span');
      r = Object.assign(document.createElement('input'), { type: 'radio', name: 'sluzba', value: q });
      s.textContent = q; l.append(r, s); $('#k-sluzba .cipy').prepend(l);
    }
    r.checked = true;
  }

  const hotovo = $('.rz-hotovo');
  function vysledek(nadpis, data, odeslano) {
    const od = data.datum.replace(/-/g, '') + 'T' + data.cas.replace(':', '') + '00';
    const doT = data.datum.replace(/-/g, '') + 'T' + d2(+data.cas.slice(0, 2) + 1) + '0000';
    // do odkazu jde jen služba a auto, žádné jméno ani telefon
    const gcal = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${odeslano ? '' : 'NEPOTVRZENO: '}Autofolie Praha, ${data.sluzba}`, dates: `${od}/${doT}`, ctz: 'Europe/Prague', location: 'Ringhofferova 115/1, Praha-Zličín', details: `${data.auto}. Tel. ${TEL}` });
    hotovo.innerHTML = `<h2></h2><p class="kdy"></p><p class="co"></p><div class="akce"><a class="btn btn-red" href="${TELH}"><span>${TEL}</span></a><a class="btn btn-ghost" target="_blank" rel="noopener"><span>Přidat do Kalendáře Google</span></a></div><button type="button" class="rz-zpet">Zpět do kalendáře</button>`;
    $('h2', hotovo).textContent = nadpis;
    $('.kdy', hotovo).textContent = `${slovy(data.datum)} v ${data.cas}`;
    $('.co', hotovo).textContent = odeslano ? `${data.sluzba}, ${data.auto}` : 'Rezervace se neodeslala. Zavolejte a termín domluvíme.';
    $('.btn-ghost', hotovo).href = gcal;
    $('.rz-zpet', hotovo).onclick = () => { hotovo.hidden = true; f.hidden = false; };
    f.hidden = true; hotovo.hidden = false; hotovo.focus({ preventScroll: true }); hotovo.scrollIntoView({ block: 'center' });
  }

  f.addEventListener('submit', async e => {
    e.preventDefault();
    const v = new FormData(f), chTermin = $('[data-ch=termin]', f);
    const spatne = ['auto', 'jmeno', 'telefon'].map(n => f.elements[n]).filter(el => !zkontroluj(el));
    if (!vybran || !v.get('cas')) {
      chTermin.textContent = vybran ? 'Vyberte hodinu.' : 'Vyberte den a hodinu.';
      if (uzky.matches) naKrok(vybran ? 2 : 1); else $('#k-den').scrollIntoView({ block: 'start', behavior: 'smooth' });
      (vybran ? $('[name=cas]:not(:disabled)', f) : $('[tabindex="0"]', mriz))?.focus({ preventScroll: true });
      return;
    }
    if (spatne.length) { if (uzky.matches && krok !== 4) naKrok(4); spatne[0].focus(); return; }
    const data = { datum: vybran, cas: v.get('cas'), sluzba: v.get('sluzba'), auto: v.get('auto').trim(), jmeno: v.get('jmeno').trim(), telefon: v.get('telefon').trim(), web: v.get('web') };
    if (!ENDPOINT) return vysledek('Zatím neodesláno', data, false);
    const b = $('[type=submit]', f); b.disabled = true;
    try {
      // tělo jako text/plain, Apps Script neumí preflight
      const odp = await (await fetch(ENDPOINT, { method: 'POST', body: JSON.stringify(data) })).json();
      if (odp.ok) { vysledek('Termín je zapsaný', data, true); obsazene.add(`${data.datum}T${data.cas}`); kalendar(); casy(); }
      else if (odp.error === 'obsazeno') { await nacti(vybran.slice(0, 7), true); naKrok(2); chTermin.textContent = 'Tento termín mezitím někdo zabral. Vyberte jiný.'; $('#k-den').scrollIntoView(); }
      else throw 0;
    } catch { vysledek('Odeslání selhalo', data, false); }
    b.disabled = false;
  });

  $('[data-demo]', f).hidden = !!ENDPOINT;
  kalendar(); souhrn(); rozlozeni();
})();

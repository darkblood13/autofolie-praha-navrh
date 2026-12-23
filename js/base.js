(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');

  const hd = $('.hd'), burger = $('.burger'), nav = $('.nav');
  const solid = () => hd.classList.toggle('solid', scrollY > 20);
  addEventListener('scroll', solid, { passive: true }); solid();
  const menu = on => { nav.classList.toggle('on', on); hd.classList.toggle('menu', on); burger.setAttribute('aria-expanded', on); document.documentElement.style.overflow = on ? 'hidden' : ''; };
  burger.addEventListener('click', () => menu(!nav.classList.contains('on')));
  addEventListener('keydown', e => e.key === 'Escape' && menu(false));
  nav.addEventListener('click', e => e.target.closest('a') && menu(false));

  // objevování při scrollu
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(e => io.observe(e));

  // velká fotka: tlačítko s data-velka
  const lb = $('dialog.lb');
  addEventListener('click', e => {
    const b = e.target.closest('[data-velka]'); if (!b || b.dataset.tazeno) return;
    $('img', lb).src = b.dataset.velka; $('img', lb).alt = b.dataset.nazev || ''; $('p', lb).textContent = b.dataset.nazev || ''; lb.showModal();
  });
  lb.addEventListener('click', e => { if (e.target.tagName !== 'IMG') lb.close(); });
})();

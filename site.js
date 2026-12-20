/* parte comune a tutte le pagine: ingresso, menu, video, disegni a tutto schermo */
const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
const body = document.body, hero = $('.hero');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
history.scrollRestoration = 'manual';

/* ---------- ingresso ---------- */
function enter(now) {
  if (!body.classList.contains('intro')) return;
  body.classList.remove('intro'); removeEventListener('wheel', onWheel);
  if (now !== true && !still) { body.classList.add('entering'); setTimeout(() => body.classList.remove('entering'), 1700); }   // prima si entra nel ristorante, poi si scorre
}
const onWheel = e => { if (e.deltaY > 0) enter(); };
$('.enter')?.addEventListener('click', enter);
addEventListener('wheel', onWheel, { passive: true });
let ty = 0; addEventListener('touchstart', e => { ty = e.touches[0].clientY; }, { passive: true });
addEventListener('touchmove', e => { if (ty - e.touches[0].clientY > 24) enter(); }, { passive: true });
addEventListener('keydown', e => { if (['ArrowDown', 'PageDown', ' '].includes(e.key)) enter(); });
if (location.hash && location.hash !== '#top') { enter(true); addEventListener('load', () => $(location.hash)?.scrollIntoView()); }

/* ---------- menu laterale ---------- */
const side = $('.side'), links = $$('a', side);
new IntersectionObserver(([e]) => side.classList.toggle('on', !e.isIntersecting), { rootMargin: '-45% 0px 0px' }).observe(hero);
const spy = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.hash === '#' + (e.target.dataset.nav || e.target.id) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }), { rootMargin: '-45% 0px -54%' });
$$('main section').forEach(s => spy.observe(s));

/* ---------- video: partono quando si vedono, un clic li mette in pausa ---------- */
const play = new IntersectionObserver(es => es.forEach(({ target: v, isIntersecting }) => { if (!isIntersecting) v.pause(); else if (!v.dataset.off) v.play().catch(() => {}); }), { threshold: .35 });
$$('video').forEach(v => {
  if (still) { v.controls = true; return; }
  v.tabIndex = 0; play.observe(v);
  const flip = () => { if (v.paused) { delete v.dataset.off; v.play(); } else { v.dataset.off = 1; v.pause(); } };
  v.addEventListener('click', flip); v.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
});

/* ---------- disegni a tutto schermo ---------- */
const viewer = $('.viewer'), vImg = viewer && $('img', viewer);
$$('img[data-xl], img[data-full]').forEach(i => {
  i.tabIndex = 0; i.setAttribute('role', 'button');
  const open = () => { vImg.src = i.hasAttribute('data-full') ? i.src : i.getAttribute('src').replace('.jpg', '-xl.jpg'); vImg.alt = i.alt; $('p', viewer).textContent = $('figcaption', i.parentNode)?.textContent || ''; viewer.classList.remove('zoom'); viewer.showModal(); };
  i.addEventListener('click', open); i.addEventListener('keydown', e => { if (e.key === 'Enter') open(); });
});
vImg?.addEventListener('click', e => {
  const b = vImg.getBoundingClientRect(), k = Math.min(b.width / vImg.naturalWidth, b.height / vImg.naturalHeight);
  const fx = (e.clientX - b.left - (b.width - vImg.naturalWidth * k) / 2) / (vImg.naturalWidth * k), fy = (e.clientY - b.top - (b.height - vImg.naturalHeight * k) / 2) / (vImg.naturalHeight * k);
  if (viewer.classList.toggle('zoom')) viewer.scrollTo(fx * vImg.naturalWidth - innerWidth / 2, fy * vImg.naturalHeight - innerHeight / 2);
});
if (viewer) $('button', viewer).addEventListener('click', () => viewer.close());

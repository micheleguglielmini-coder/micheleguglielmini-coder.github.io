/* ---------- le stanze: partono ammucchiate e si dispongono nell'area edificabile ---------- */
const ROOMS = [{"c":"#f69342","r":2.148,"a":[77.47,34.85],"b":[73.1,37.24]},{"c":"#f69342","r":2.148,"a":[76.52,30.48],"b":[76.14,33.06]},{"c":"#f69342","r":2.091,"a":[78.61,30.48],"b":[80.32,33.66]},{"c":"#905be9","r":2.471,"a":[80.89,23.71],"b":[77.66,25.1]},{"c":"#72acd1","r":1.768,"a":[77.47,29.68],"b":[73.29,28.48]},{"c":"#aed48d","r":3.422,"a":[72.91,39.23],"b":[67.58,37.44]},{"c":"#aed48d","r":3.422,"a":[74.62,35.65],"b":[77.85,42.82]},{"c":"#c6373b","r":3.327,"a":[51.42,65.51],"b":[71.58,47.19]},{"c":"#b79570","r":3.042,"a":[63.97,48.79],"b":[52.66,51.18]},{"c":"#474482","r":1.711,"a":[67.77,46.0],"b":[56.75,46.8]},{"c":"#667dbc","r":1.274,"a":[65.11,45.6],"b":[54.28,44.01]},{"c":"#aed48d","r":2.604,"a":[66.06,47.59],"b":[58.08,54.76]},{"c":"#925e4d","r":1.331,"a":[65.68,49.58],"b":[54.66,58.74]}];
$$('.layout').forEach(box => {
  const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), H = 54.15;   // larghezza 100, proporzione della tavola
  svg.setAttribute('viewBox', `0 0 100 ${H}`); svg.setAttribute('aria-hidden', 'true');
  const at = (c, [x, y]) => { c.style.cx = x + 'px'; c.style.cy = y * H / 100 + 'px'; };
  const cs = [...ROOMS].sort((a, b) => b.r - a.r).map(q => { const c = document.createElementNS(NS, 'circle'); c.setAttribute('r', q.r); c.setAttribute('fill', q.c); c.setAttribute('stroke', '#0a0a0a'); c.setAttribute('stroke-width', .18); at(c, still ? q.b : q.a); svg.append(c); return [c, q]; });
  box.append(svg); if (still) return;
  let timer = 0, open = false;
  const flip = () => { open = !open; cs.forEach(([c, q]) => at(c, open ? q.b : q.a)); timer = setTimeout(flip, open ? 6000 : 2800); };
  new IntersectionObserver(([e]) => { clearTimeout(timer); if (e.isIntersecting) timer = setTimeout(flip, open ? 4000 : 900); }, { threshold: .5 }).observe(box);
});

/* ---------- disegni a fasi sovrapposte: forma e struttura ---------- */
$$('.phases').forEach(ph => {
  const imgs = $$('.pic img', ph), btns = $$('button', ph), say = $('.say', ph); let now = -1, timer = 0, held = still;
  function show(i) {
    if (i === now) return;
    imgs.forEach((m, k) => { m.classList.toggle('was', k === now); m.classList.toggle('on', k === i); m.tabIndex = k === i ? 0 : -1; });
    btns.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'));
    say.textContent = btns[i].dataset.say; now = i;
  }
  const next = () => { clearTimeout(timer); if (!held) timer = setTimeout(() => { if (!viewer.open) show((now + 1) % imgs.length); next(); }, now === imgs.length - 1 ? 5500 : 3000); };
  btns.forEach((b, i) => b.addEventListener('click', () => { held = true; clearTimeout(timer); show(i); }));   // chi sceglie una fase resta li'
  new IntersectionObserver(([e]) => { if (e.isIntersecting) next(); else clearTimeout(timer); }, { threshold: .4 }).observe(ph);
  show(still ? imgs.length - 1 : 0);
});

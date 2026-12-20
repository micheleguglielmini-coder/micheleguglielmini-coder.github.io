/* approfondimenti in fondo a ogni progetto: ogni voce apre l'album completo di un corso.
   In ordine cronologico, dal meno recente. Per aggiungerne uno: cartella albums/<id> con cover.jpg, 01.jpg, 01-s.jpg, 02.jpg… e una voce qui sotto.
   chapters: [nome, prima pagina]
   Più documenti dello stesso progetto: docs: [{ name, id: '<id>/<cartella>', pages, chapters }, …], cover.jpg resta in albums/<id> */
const ALBUMS = [
  {
    id: 'fagerborg', title: 'Fagerborg Kindergarten', text: 'Study of a built kindergarten in Oslo by Reiulf Ramstad Arkitekter',
    course: 'Building Technology and Construction Management Studio', school: 'Politecnico di Milano, 2024–2025', credit: 'Group project',
    docs: [
      { name: 'Drawings', id: 'fagerborg/drawings', pages: 153, chapters: [['Building', 1], ['Architecture', 5], ['Layers', 12], ['Spaces', 16], ['Functions', 23], ['Technology', 26], ['Structure', 31], ['Work breakdown', 36], ['Method sheets', 39], ['Cost estimate', 65], ['Manual estimate', 104], ['Durations', 123], ['Gantt', 128], ['Site layout', 133], ['Site phases', 140], ['BIM model', 150], ['Conclusions', 153]] },
      { name: 'Report', id: 'fagerborg/report', pages: 118, chapters: [['Contents', 1], ['Opaque wall', 9], ['Wall optimisation', 37], ['Wall and floor thermal bridge', 67], ['Glazed wall', 79], ['Glazing optimisation', 97], ['Wall and window thermal bridge', 108]] }
    ]
  },
  {
    id: 'vertigo', title: 'Vertigo', text: 'From architectural design to structure, envelope, energy and services, in BIM',
    course: 'Building Technology and Building Services Studios', school: 'Politecnico di Milano, 2024–2025', credit: 'Group project', pages: 97,
    chapters: [['Architecture', 1], ['Functions', 17], ['Fire safety', 20], ['Technology', 31], ['Energy', 62], ['Water', 65], ['Ventilation', 75], ['Heating and cooling', 85], ['Electrical', 90], ['BIM model', 96]]
  },
  {
    id: 'repubblica', title: 'Piazza della Repubblica, Milan', text: 'Historical study of the square and the Central Station',
    course: 'History of Architecture 2', school: 'Politecnico di Milano, 2024–2025', credit: 'Group project',
    docs: [
      { name: 'Dossier', id: 'repubblica/dossier', pages: 108, chapters: [['The square', 1], ['Critical reading', 10], ['Maps of Milan', 22], ['Maps of the square', 39], ['Timeline', 48], ['Central Station', 52], ['Cladding and sculpture', 68], ['Tracks and ticket hall', 81], ['Roof', 90], ['Sources', 107]] },
      { name: 'Maps', id: 'repubblica/maps', pages: 24, chapters: [['Milan since 1751', 1], ['Transport', 14], ['The square, 1884–2020', 17], ['Current plans', 21]] },
      { name: 'Photographs', id: 'repubblica/photos', pages: 8, chapters: [['Exterior', 1], ['Interior', 4], ['Roof and tracks', 7]] }
    ]
  },
  {
    id: 'calvairate', title: 'Urban Planning Course, Calvairate', text: 'Integrated urban regeneration strategies, Milan',
    course: 'Territorial Economics and Planning Studio', school: 'Politecnico di Milano, 2025–2026', credit: 'Group project', pages: 25,
    chapters: [['Context', 1], ['Neighbourhood', 5], ['SWOT', 8], ['Masterplan', 10], ['North–south axis', 11], ['Cross streets', 14], ['Energy', 16], ['Renders', 17], ['Summary', 20], ['Survey sheets', 21]]
  }
];
(() => {
  const el = (h) => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstChild; };
  const main = document.querySelector('main'), nn = n => String(n).padStart(2, '0');
  const sec = el(`<section id="more"><h2>In depth</h2><p class="note long">Complete course albums, to leaf through sheet by sheet.</p><ul class="albums"></ul></section>`);
  ALBUMS.forEach(a => {
    const D = a.docs || [{ ...a }], one = D.length === 1; D.forEach(d => { d.title = a.title; d.docs = D; });
    const tag = one ? 'button type="button"' : 'div';
    const li = el(`<li><${tag} class="item"><img src="albums/${a.id}/cover.jpg" width="960" height="540" loading="lazy" alt=""><span class="name">${a.title}<small>${a.text}</small></span><span class="info">${a.course}<br>${a.school}<br>${a.credit}</span><span class="open">${one ? `Open the album<br>${a.pages} sheets` : ''}</span></${one ? 'button' : 'div'}></li>`);
    if (one) li.firstChild.addEventListener('click', () => open(D[0]));
    else D.forEach(d => { const b = el(`<button type="button">${d.name}<br>${d.pages} sheets</button>`); b.onclick = () => open(d); li.querySelector('.open').append(b); });
    sec.querySelector('ul').append(li);
  });
  main.append(sec); document.querySelector('.side').append(el('<a href="#more">In depth</a>'));

  const box = el(`<dialog class="album"><div class="bar"><div class="t"></div><p class="n" aria-live="polite"></p><button type="button" class="x">Close</button></div>
    <div class="sheet"><img alt=""></div><button type="button" class="go prev" aria-label="Previous sheet">‹</button><button type="button" class="go nxt" aria-label="Next sheet">›</button>
    <div class="index"><div class="chap"></div><div class="strip"></div></div></dialog>`);
  document.body.append(box);
  const q = s => box.querySelector(s), img = q('.sheet img'), sheet = q('.sheet'), strip = q('.strip'), chap = q('.chap');
  let A, p = 1;
  const src = (n, s = '') => `albums/${A.id}/${nn(n)}${s}.jpg`;
  function show(n, smooth = true) {
    p = Math.max(1, Math.min(A.pages, n)); box.classList.remove('zoom'); sheet.scrollTo(0, 0);
    const i = A.chapters.findLastIndex(c => c[1] <= p);
    img.style.backgroundImage = `url(${src(p, '-s')})`; img.src = src(p); img.alt = `${A.title}, ${A.chapters[i][0]}, sheet ${p}`;
    q('.n').textContent = `${p} / ${A.pages}`; q('.prev').disabled = p === 1; q('.nxt').disabled = p === A.pages;
    [...chap.children].forEach((b, k) => b.toggleAttribute('aria-current', k === i));
    [...strip.children].forEach((b, k) => b.toggleAttribute('aria-current', k === p - 1));
    [strip.children[p - 1], chap.children[i]].forEach(c => c.parentNode.scrollTo({ left: c.offsetLeft - (c.parentNode.clientWidth - c.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' }));
    [p + 1, p - 1].forEach(k => { if (k > 0 && k <= A.pages) new Image().src = src(k); });
  }
  function open(a) {
    if (A !== a) {
      A = a; q('.t').replaceChildren(el(`<span>${a.title}</span>`), ...(a.docs.length > 1 ? a.docs.map(d => { const b = el(`<button type="button">${d.name}</button>`); b.toggleAttribute('aria-current', d === a); b.onclick = () => open(d); return b; }) : [])); box.setAttribute('aria-label', `${a.title}${a.name ? ', ' + a.name : ''}, course album`); p = 1;
      chap.replaceChildren(...a.chapters.map(([t, n]) => { const b = el(`<button type="button">${t}</button>`); b.onclick = () => show(n); return b; }));
      strip.replaceChildren(...Array.from({ length: a.pages }, (_, k) => { const b = el(`<button type="button" aria-label="Sheet ${k + 1}"><img loading="lazy" src="${src(k + 1, '-s')}" width="320" height="226" alt=""></button>`); b.onclick = () => show(k + 1); return b; }));
    }
    if (!box.open) box.showModal(); show(p, false);
  }
  q('.x').onclick = () => box.close(); q('.prev').onclick = () => show(p - 1); q('.nxt').onclick = () => show(p + 1);
  box.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key];
    if (d) { e.preventDefault(); e.stopPropagation(); show(p + d); } else if (e.key === 'Home') show(1); else if (e.key === 'End') show(A.pages);
  });
  /* un clic ingrandisce nel punto toccato, un altro torna al foglio intero */
  img.addEventListener('click', e => {
    const b = img.getBoundingClientRect(), k = Math.min(b.width / img.naturalWidth, b.height / img.naturalHeight), w = img.naturalWidth, h = img.naturalHeight;
    const fx = (e.clientX - b.left - (b.width - w * k) / 2) / (w * k), fy = (e.clientY - b.top - (b.height - h * k) / 2) / (h * k);
    if (box.classList.toggle('zoom')) sheet.scrollTo(fx * w - sheet.clientWidth / 2, fy * h - sheet.clientHeight / 2);
  });
  let x0 = null;
  sheet.addEventListener('touchstart', e => { x0 = e.touches.length === 1 && !box.classList.contains('zoom') ? e.touches[0].clientX : null; }, { passive: true });
  sheet.addEventListener('touchend', e => { if (x0 === null) return; const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) show(p + (d < 0 ? 1 : -1)); x0 = null; });
})();
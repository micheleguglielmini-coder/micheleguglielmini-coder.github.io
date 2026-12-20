/* pagina principale: pallini dei software e acqua che si muove piano (senza WebGL resta la foto ferma) */
$$('.skills td').forEach(td => { const n = +td.dataset.n; td.innerHTML = `<span role="img" aria-label="${n} out of 5">${Array.from({ length: 5 }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</span>`; });

/* foto della scuola: sul bordo destro, all'altezza del mouse; con il tocco o la tastiera compare sotto il nome */
{
  const peek = document.createElement('img'); peek.className = 'peek'; peek.alt = ''; document.body.append(peek);
  const all = $$('.school'), cache = {}; let cur = null, at = null;
  const put = () => {
    if (!cur) return;
    const w = peek.offsetWidth, h = peek.offsetHeight, W = document.documentElement.clientWidth, H = innerHeight, r = cur.getBoundingClientRect(), m = 12;
    let x = at ? $('.cv').getBoundingClientRect().right - w : r.left, y = at ? at.y - h / 2 : r.bottom + 12;
    if (at && x < r.right + 16) y = r.bottom + 12;   // finestra stretta: sotto il nome, per non coprirlo
    if ((!at || x < r.right + 16) && y + h > H - m) y = r.top - h - 12;
    peek.style.transform = `translate(${Math.max(m, Math.min(x, W - w - m))}px, ${Math.max(m, Math.min(y, H - h - m))}px)`;
  };
  const hide = () => { cur?.classList.remove('on'); cur = null; peek.classList.remove('on'); };
  const show = async (b, p) => {
    if (cur !== b) hide(); cur = b; at = p; b.classList.add('on');
    await cache[b.dataset.img]?.decode().catch(() => {}); if (cur !== b) return;
    const im = cache[b.dataset.img]; peek.width = im.naturalWidth; peek.height = im.naturalHeight; peek.src = im.src; put(); peek.classList.add('on');
  };
  new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); all.forEach(b => { (cache[b.dataset.img] = new Image()).src = b.dataset.img; }); } }, { rootMargin: '100%' }).observe($('#curriculum'));
  all.forEach(b => {
    b.addEventListener('pointerenter', e => e.pointerType === 'mouse' && show(b, { x: e.clientX, y: e.clientY }));
    b.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' && cur === b) { at = { x: e.clientX, y: e.clientY }; put(); } });
    b.addEventListener('pointerleave', e => e.pointerType === 'mouse' && hide());
    b.addEventListener('focus', () => b.matches(':focus-visible') && show(b, null)); b.addEventListener('blur', hide);
    b.addEventListener('click', e => { if (e.pointerType === 'touch' || e.pointerType === 'pen') cur === b ? hide() : show(b, null); });
  });
  addEventListener('scroll', hide, { passive: true }); addEventListener('keydown', e => e.key === 'Escape' && hide());
  addEventListener('pointerdown', e => { if (!e.target.closest('.school')) hide(); });
}

/* nome e frase occupano tutta la larghezza: si misura il testo e lo spazio che avanza va tra le lettere */
function spread() {
  const box = $('.hero-text > div'), wide = innerWidth > 760, name = $('.hero h1'), rows = [...$$('.hero h1 span'), ...$$('.sub span')];
  [name, ...rows].forEach(e => e.style.letterSpacing = '');
  const right = box.getBoundingClientRect().right;
  (wide ? [name, ...$$('.sub span')] : $$('.hero h1 span')).forEach(e => {
    e.style.letterSpacing = '0px'; const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect();
    e.style.letterSpacing = Math.max(0, (right - b.left - b.width) / (e.textContent.length - 1)) + 'px';
  });
}
spread(); document.fonts.ready.then(spread); addEventListener('resize', spread);

(async () => {
  if (still) return;
  const cv = $('.hero-live'), pic = $('.hero-still'), gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) return;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }'));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, `precision highp float; varying vec2 v; uniform sampler2D t; uniform vec2 crop; uniform float s, asp;
    float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
    float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + 1.), f.x), f.y) - .5; }
    void main(){
      float y = 1. - v.y, d = 1. / (.22 + y);                       /* più lontano = onde più fitte e più basse */
      vec2 g = vec2((v.x - .5) * asp * d * 2.2, d * 7.);
      float a = n(g * vec2(1., 1.3) + vec2(s * .16, s * .34)) + .5 * n(g * vec2(2.1, 2.7) + vec2(-s * .22, s * .47));
      float b = n(g * vec2(1.2, 1.5) + vec2(7. - s * .13, s * .29)) + .5 * n(g * vec2(2.4, 2.9) + vec2(3. + s * .2, s * .41));
      vec2 q = v + vec2(a, b * .75) * .02 / d;
      q = (clamp(q, 0., 1.) - .5) * crop + .5;
      vec3 c = texture2D(t, q * .97 + .015).rgb;
      gl_FragColor = vec4(c * (1. + .22 * a), 1.); }`));
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'p'), 2, gl.FLOAT, false, 0, 0);
  const u = k => gl.getUniformLocation(pr, k), U = { crop: u('crop'), s: u('s'), asp: u('asp') };
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(([a, b]) => gl.texParameteri(gl.TEXTURE_2D, a, b));
  const load = () => { try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, pic); return true; } catch { return false; } };
  await pic.decode().catch(() => {}); if (!load()) return;
  pic.addEventListener('load', load);   // girando il telefono cambia la foto
  let raf = 0;
  function draw(now) {
    const r = Math.min(devicePixelRatio || 1, 1.5), w = Math.round(cv.clientWidth * r), h = Math.round(cv.clientHeight * r);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    const a = w / h, b = pic.naturalWidth / pic.naturalHeight;
    gl.uniform2f(U.crop, Math.min(1, a / b), Math.min(1, b / a)); gl.uniform1f(U.asp, a); gl.uniform1f(U.s, now / 1000);
    gl.drawArrays(gl.TRIANGLES, 0, 3); cv.classList.add('on'); raf = requestAnimationFrame(draw);
  }
  new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting) raf = requestAnimationFrame(draw); }).observe(hero);
})();

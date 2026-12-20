const canvas = $('.hero-live');

/* ---------- acqua viva: lo shader sposta solo i pixel del lago ---------- */
const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }';
const FRAG = `precision highp float;
uniform sampler2D img, msk, ppl; uniform vec2 res, size, off, dim, org; uniform float t, shore; uniform vec4 seat[12];
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
float wave(vec2 p){ return n(p + vec2(t*.35, t*.9)) * .6 + n(p * 2.1 + vec2(-t*.6, t*1.3)) * .4 - .5; }
void main(){
  vec2 px = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y), uv = (px - off) / size;
  float below = max(uv.y - 1., 0.), above = max(-uv.y, 0.);
  vec2 q = uv; if (q.y > 1.) { float k = 1. - shore - .035; q.y = 1. - k + abs(mod(q.y - 1., 2. * k) - k); }   // sotto il bordo continua solo la fascia d'acqua
  float m = uv.y > 1. ? 1. : texture2D(msk, clamp(q, 0., 1.)).r;
  float d = max(uv.y - shore, 0.) + .05;                  // piu' vicino = onde piu' grandi
  vec2 w = vec2((uv.x - .5) / (d + .12) * 4.2, 5.5 / (d + .12));
  float a = wave(w * vec2(1., 1.5)), b = wave(w * vec2(1.7, 2.6) + 19.);
  vec2 s = q + vec2(a * .020 + b * .008, b * .010) * m * (.25 + d * 2.2);
  // interni: P sono i pixel del render largo
  vec2 P = uv * dim - org, I = (P - vec2(530., 300.)) / vec2(1030., 340.);
  float in_ = step(0., I.x) * step(I.x, 1.) * step(0., I.y) * step(I.y, 1.);
  if (in_ > .5) {
    float pane = smoothstep(3.6, 10., abs(mod(P.x - 1001.45, 89.1) - 44.55));   // i montanti restano dritti
    for (int i = 0; i < 12; i++) { vec4 k = seat[i]; float run = step(10., float(i) + .5);
      float w = exp(-pow((P.x - k.x) / mix(13., 24., run), 2.)) * smoothstep(k.y - 17., k.y - 7., P.y) * (1. - smoothstep(k.y + mix(6., 40., run), k.y + mix(34., 78., run), P.y));
      s -= k.zw * w * pane / dim; }
  }
  if (uv.y <= 1.) s.y = min(s.y, .999);
  vec3 c = texture2D(img, clamp(s, .001, .999)).rgb;
  if (uv.y < 0.) { c = vec3(0.); for (int i = 0; i < 9; i++) c += texture2D(img, vec2(clamp(uv.x + (float(i) - 4.) * .03, .01, .99), .004)).rgb; c /= 9.; }
  float l = dot(c, vec3(.3, .6, .1));
  c *= 1. + m * (a * .55 + smoothstep(.12, .6, l) * b * 1.5);   // i riflessi si accendono e si spengono
  if (in_ > .5) {
    c *= 1. + step(450., P.y) * smoothstep(.55, .85, l) * (n(vec2(t * 5., floor(P.x / 24.) * 7.)) - .5) * .34;   // candele
    vec4 k = texture2D(ppl, I); c = c * (1. - k.a) + k.rgb;
  }
  c *= 1. - min(below * .9, .55); c *= 1. - min(above * .35, .4);
  gl_FragColor = vec4(c, 1.);
}`;
const view = { gl: null, u: {}, tex: {}, kind: '', t: 0, speed: 1, out: 0, last: 0, raf: 0 };
const wide = () => hero.clientWidth / innerHeight > 1.25;
const SHAPE = { wide: [2089 / 1175, .752, 2089, 1175, 0, 0], tall: [2574 / 1536, .801, 2574, 1536, 239, 308] };

/* ---------- persone: un cameriere in sala, disegnato dietro a tavoli e montanti; in palestra si muove solo chi corre ---------- */
const crowd = document.createElement('canvas'), cx = crowd.getContext('2d'), Q = 1.1;
crowd.width = 1030 * Q; crowd.height = 340 * Q;
const soft = document.createElement('canvas'), sx = soft.getContext('2d'), SQ = .95; soft.width = 110 * SQ; soft.height = 110 * SQ;   // piccola apposta: resta morbido come la foto
const front = new Image(); front.src = INSIDE;
// tappe [x, secondi di sosta]: solo fra i tavoli, sempre lontano dalle due pareti (la sala va da 545 a 1560)
const WAITER = { y: 614, h: 85, v: 38, from: 2, stops: [[716, 5], [862, 4], [1168, 6], [1318, 5], [1168, 0], [1010, 3], [716, 0]], legs: [] };
{ const w = WAITER; let t = 0; w.stops.forEach(([x, p], i) => { const n = w.stops[i + 1], was = w.legs.at(-1)?.dir || -1, dir = n ? Math.sign(n[0] - x) : was; if (p) w.legs.push({ t0: t, t1: t += p, x0: x, x1: x, was, dir }); if (n) w.legs.push({ t0: t, t1: t += Math.abs(n[0] - x) / w.v, x0: x, x1: n[0], was: dir, dir }); }); w.T = t; }
const polar = (p, a, l) => [p[0] + Math.sin(a) * l, p[1] + Math.cos(a) * l], ease2 = k => k * k * (3 - 2 * k);
// arto affusolato: largo all'attacco, stretto in fondo
function taper(p, q, a, b, c) { const n = Math.atan2(q[1] - p[1], q[0] - p[0]); sx.fillStyle = c; sx.beginPath(); sx.arc(p[0], p[1], a, n + Math.PI / 2, n - Math.PI / 2); sx.arc(q[0], q[1], b, n - Math.PI / 2, n + Math.PI / 2); sx.fill(); }
function shape(c, pts) { sx.fillStyle = c; sx.beginPath(); sx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 4) sx.quadraticCurveTo(pts[i], pts[i + 1], pts[i + 2], pts[i + 3]); sx.fill(); }
function waiter(turn, ph, go, serve) {
  const dark = '#1b120c', cloth = '#241811', shirt = '#4a2e1c', lit = '#5f3d26', skin = '#573019';
  sx.setTransform(SQ, 0, 0, SQ, 0, 0); sx.clearRect(0, 0, 110, 110); sx.translate(55, 106 - Math.abs(Math.cos(ph)) * go * .9); sx.scale(turn, 1);
  const feet = [0, Math.PI].map(s => { const a = Math.sin(ph + s) * .36 * go, k = polar([0, -49], a + .03, 25), f = polar(k, a - .05 - Math.max(0, Math.cos(ph + s)) * .62 * go, 22); return [k, f]; });
  const lean = .03 + .16 * serve; sx.save(); sx.translate(0, -50); sx.rotate(lean); sx.translate(0, 50);
  { const e = polar([-1, -78], -.18 - Math.sin(ph) * .22 * go, 15); taper([-1, -78], e, 2.9, 2.2, shirt); taper(e, polar(e, .5, 13), 2.2, 1.6, shirt); }   // braccio lontano
  sx.restore();
  feet.forEach(([k, f], i) => { taper([0, -49], k, 4.6, 3.3, dark); taper(k, f, 3.1, 1.9, dark); taper([f[0] - .5, f[1] + 1.4], [f[0] + 5, f[1] + 2.2], 1.7, 1.2, '#0f0a07'); });
  const [x1, x2] = feet.map(([k, f]) => k[0] * .55 + f[0] * .45), lo = Math.min(x1, x2) - 4.6, hi = Math.max(x1, x2) + 5;
  shape(cloth, [-5.6, -55, -7.6, -40, lo, -19, (lo + hi) / 2, -17.4, hi, -19, 7, -40, 5.4, -55, 0, -57, -5.6, -55]);   // grembiule lungo: segue il passo
  sx.save(); sx.translate(0, -50); sx.rotate(lean); sx.translate(0, 50);
  shape(shirt, [-4, -84, -7.4, -80, -6.9, -68, -6.6, -60, -5.5, -53, 0, -51, 5.4, -53, 7.4, -66, 6.2, -77, 5, -83, 1, -85.4, -2, -86, -4, -84]);
  shape(dark, [-3.6, -83, -6.9, -78, -6.8, -67, -6.6, -60, -5.6, -52, 0, -50, 4.2, -52, 4.6, -66, 2.4, -78, 0, -84, -3.6, -83]);   // gilet
  taper([.6, -83], [1.6, -88], 2.4, 2.2, skin); shape(skin, [-2, -93, -2, -87.6, 2, -87, 5.4, -86.6, 5.6, -90, 6.9, -91.4, 5.6, -93, 5.6, -98, 1, -98, -2, -98, -2, -93]);
  shape('#140c07', [-2.6, -89.4, -4.4, -95, -1.6, -98.4, 2, -101, 5.6, -97.6, 5, -95.6, 2.6, -95.6, 1.4, -93, .2, -90.6, -1, -88.6, -2.6, -89.4]);
  const e = polar([.8, -78.6], .22 + serve * .5, 14.5), h = polar(e, 1.75 - serve * .35, 13);   // braccio col vassoio
  taper([.8, -78.6], e, 3.9, 3, lit); taper(e, h, 3, 2.1, lit); taper(h, [h[0] + 2, h[1] - .6], 1.9, 1.5, skin);
  sx.fillStyle = '#caa066'; sx.beginPath(); sx.ellipse(h[0] + 4, h[1] - 2.3, 8.6, 1.1, 0, 0, 7); sx.fill();
  sx.fillStyle = '#efcf96'; sx.fillRect(h[0] + .6, h[1] - 8, 1.7, 5.4); sx.fillRect(h[0] + 5.6, h[1] - 6.6, 2.5, 4);
  sx.restore();
}
function drawCrowd(t) {
  cx.setTransform(Q, 0, 0, Q, -530 * Q, -300 * Q); cx.globalCompositeOperation = 'source-over'; cx.clearRect(530, 300, 1030, 340);
  const w = WAITER, q = (t + w.from) % w.T, l = w.legs.find(l => q < l.t1) || w.legs[0], T = l.t1 - l.t0, s = q - l.t0, len = Math.abs(l.x1 - l.x0), d = len * s / T;
  const go = len ? Math.min(1, d / 10, (len - d) / 10) : 0, rest = T - s;
  let turn = l.dir; if (!len && l.was !== l.dir) { const k = ease2(Math.min(1, Math.max(0, 1 - rest / .9))), c = Math.cos(k * Math.PI); turn = l.was * Math.sign(c || 1) * (.62 + .38 * Math.abs(c)); }   // si gira, non si ribalta
  const serve = len ? 0 : ease2(Math.max(0, Math.min(1, (s - .4) / 1, (rest - 1) / 1)));
  waiter(turn, d / (w.h * .68) * Math.PI * 2, go, serve);
  const u = w.h / 100; cx.globalAlpha = .96; cx.drawImage(soft, l.x0 + (l.x1 - l.x0) * s / T - 55 * u, w.y - 106 * u, 110 * u, 110 * u); cx.globalAlpha = 1;
  cx.globalCompositeOperation = 'destination-out'; if (front.complete) cx.drawImage(front, 530, 300); cx.globalCompositeOperation = 'source-over';
}
// chi corre sui tapis roulant: gli altri restano fermi come nella foto
const RUN = [[1087, 313, 8.6], [1171, 318, 8.1]], seats = new Float32Array(48);
function moveSeats(t) { RUN.forEach(([x, y, f], i) => seats.set([x, y, 1.4 * Math.sin(t * f / 2 + i), 3 * Math.abs(Math.sin(t * f / 2 + i)) - 1.5], 40 + i * 4)); }

function load(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
function texture(gl) {
  const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x);
  for (const k of ['WRAP_S', 'WRAP_T']) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl.CLAMP_TO_EDGE);
  for (const k of ['MIN', 'MAG']) gl.texParameteri(gl.TEXTURE_2D, gl[`TEXTURE_${k}_FILTER`], gl.LINEAR); return x;
}
let localHero;
async function sources(kind) {
  if (location.protocol !== 'file:') return [`kinesis/hero-${kind}.jpg`, `kinesis/hero-${kind}-mask.png`];
  // aperta con doppio clic: il browser blocca le immagini locali nello shader, quindi uso la copia incorporata
  localHero ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'kinesis/hero-local.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
  await localHero; return [HERO_LOCAL[kind], HERO_LOCAL[kind + 'Mask']];
}
async function useImage(kind) {
  const { gl } = view; view.kind = kind;
  if (!view.tex[kind]) {
    const pair = await Promise.all((await sources(kind)).map(load));
    view.tex[kind] = pair.map(im => { const x = texture(gl);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); return x; });
  }
}
function draw() {
  const { gl, u, kind, tex } = view; if (!gl || !tex[kind]) return;
  const r = Math.min(devicePixelRatio || 1, 1.75), W = Math.round(hero.clientWidth * r), H = Math.round(hero.clientHeight * r);
  if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; gl.viewport(0, 0, W, H); }
  const [ar, shore] = SHAPE[kind]; let w, h, x, y;
  if (kind === 'wide') { w = Math.max(W, H * ar); h = w / ar; x = (W - w) / 2; y = 0; }
  else { w = W / .68; h = w / ar; x = (W - w) / 2; y = Math.max(0, (H - h) * .42); }
  tex[kind].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); });
  drawCrowd(view.t); moveSeats(view.t);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, view.ppl); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, crowd); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.uniform1i(u.ppl, 2); gl.uniform4fv(u.seat, seats); gl.uniform2f(u.dim, SHAPE[kind][2], SHAPE[kind][3]); gl.uniform2f(u.org, SHAPE[kind][4], SHAPE[kind][5]);
  gl.uniform1i(u.img, 0); gl.uniform1i(u.msk, 1); gl.uniform2f(u.res, W, H); gl.uniform2f(u.size, w, h); gl.uniform2f(u.off, x, y);
  gl.uniform1f(u.t, view.t); gl.uniform1f(u.shore, shore); gl.drawArrays(gl.TRIANGLES, 0, 3); canvas.classList.add('on');
}
function frame(now) {
  const dt = Math.min((now - view.last) / 1000, .05); view.last = now;
  if (!body.classList.contains('intro') && (view.out += dt) > 1.8) view.speed = 0;   // dopo il clic il render vivo lascia il posto al ristorante
  view.t += dt * view.speed; draw();
  view.raf = view.speed > 0 ? requestAnimationFrame(frame) : 0;
}
async function start() {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!gl) return;
  const p = gl.createProgram();
  for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); gl.attachShader(p, o); }
  gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
  for (const k of ['ppl', 'dim', 'org', 'seat', 'img', 'msk', 'res', 'size', 'off', 't', 'shore']) view.u[k] = gl.getUniformLocation(p, k);
  view.gl = gl; view.ppl = texture(gl); view.t = 20; await useImage(wide() ? 'wide' : 'tall');
  if (still) { view.speed = 0; draw(); } else { view.last = performance.now(); view.raf = requestAnimationFrame(frame); }
}
start().catch(e => console.warn('Render statico:', e));   // senza WebGL resta l'immagine ferma
new ResizeObserver(async () => { if (!view.gl) return; const k = wide() ? 'wide' : 'tall'; if (k !== view.kind) await useImage(k); if (!view.raf) draw(); }).observe(hero);

/* ---------- esploso: i piani si aprono, poi compaiono i percorsi ---------- */
const axo = $('.axo');
if (axo && !still) {
  const NS = 'http://www.w3.org/2000/svg', RED = '#ff5450', PALE = '#ffaaa4', WHITE = '#f4f5f7';
  const el = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
  const svg = el('svg', { viewBox: '110 690 1260 1735', role: 'img', 'aria-label': axo.firstElementChild.alt }), scene = el('g', {}, svg);
  const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * k * (k * (6 * k - 15) + 10), span = (t, a, b) => (t - a) / (b - a);
  // piano: immagine, quota di partenza, distanza dal piano terra nel disegno originale
  const order = [['ground', 1660, 780, 0], ['first', 895, 765, 756], ['top', 100, 795, 1528]], floors = {};
  const ties = [], corners = [[248, 2154], [493, 2294], [1047, 1693], [1291, 1836]];
  order.forEach(([name, y, h, d], i) => {
    if (i) corners.forEach(([x, cy]) => ties.push({ i, cy, e: el('line', { x1: x, x2: x, stroke: WHITE, 'stroke-width': 1.6, 'stroke-dasharray': '7 6' }, scene) }));
    const g = el('g', {}, scene); el('image', { href: `kinesis/level-${name}.png`, x: 110, y, width: 1260, height: h }, g); floors[name] = { g, d, i };
  });
  // frecce: piano, da, a, colore, inizio e durata in secondi
  const arrows = [
    ['ground', 125, 2219, 170, 2193, RED, 3.0, .5], ['ground', 125, 2244, 163, 2223, PALE, 3.1, .5], ['ground', 174, 2276, 212, 2253, PALE, 3.2, .5], ['ground', 360, 2381, 398, 2359, PALE, 3.3, .5],
    ['ground', 248, 2228, 321, 2268, PALE, 3.4, .6], ['ground', 426, 2327, 352, 2286, PALE, 3.4, .6], ['ground', 1268, 2005, 1230, 1985, RED, 3.5, .5],
    ['ground', 277, 2312, 363, 2263, RED, 3.7, .5], ['ground', 400, 2241, 863, 1975, RED, 4.1, 1.2], ['ground', 428, 2394, 1249, 1920, RED, 3.7, 1.7],
    ['ground', 905, 1950, 949, 1974, WHITE, 5.0, .4], ['ground', 889, 2017, 926, 2038, WHITE, 5.0, .4], ['ground', 652, 2157, 689, 2178, WHITE, 4.8, .4], ['ground', 520, 2082, 482, 2061, WHITE, 4.8, .4], ['ground', 975, 1821, 937, 1800, WHITE, 5.1, .4], ['ground', 1102, 1895, 1139, 1916, WHITE, 5.1, .4],
    ['first', 917, 1263, 492, 1506, RED, 6.1, 1.1], ['first', 917, 1263, 754, 1174, RED, 6.1, .8], ['first', 917, 1263, 1212, 1090, RED, 6.1, 1, 'first-wall'],
    ['top', 943, 402, 1138, 290, RED, 7.0, .8],
  ].map(([f, x0, y0, x1, y1, c, t0, dt, clip]) => {
    const len = Math.hypot(x1 - x0, y1 - y0), g = el('g', clip ? { 'clip-path': `url(#${clip})` } : {}, floors[f].g);
    return { x0, y0, ux: (x1 - x0) / len, uy: (y1 - y0) / len, len, t0, dt, w: len > 120 ? 4 : 3.2, head: len > 120 ? 27 : 19, p: el('path', { fill: c }, g) };
  });
  const clip = el('clipPath', { id: 'first-wall' }, svg); el('path', { d: 'M0 900H1004V1700H0ZM1015 900H1400V1700H1015Z' }, clip);   // dietro il muro la freccia non si vede
  const lift = el('path', { fill: PALE }, scene);
  function arrow(a, k) {
    if (k <= 0) { a.p.setAttribute('d', ''); return; }
    const L = a.len * k, hd = Math.min(a.head, L), { ux, uy, x0, y0, w } = a, at = (l, s, b) => `${(x0 + ux * l + b[0] * s).toFixed(1)} ${(y0 + uy * l + b[1] * s).toFixed(1)}`;
    const b = [Math.sign(ux) * .866, -Math.sign(uy) * .5], n = L - hd;   // la punta e' appoggiata sul piano, in assonometria
    a.p.setAttribute('d', `M${at(0, -w, b)}L${at(n, -w, b)}L${at(n, -w * 2.9, b)}L${at(L, 0, b)}L${at(n, w * 2.9, b)}L${at(n, w, b)}L${at(0, w, b)}Z`);
  }
  let T = 0, last = 0, id = 0; const END = 8.2;
  function paint() {
    const e = ease(span(T, .7, 2.9)), gap = 58 + (480 - 58) * e, up = i => -i * gap;
    scene.setAttribute('transform', `translate(0 ${(-419 * (1 - e)).toFixed(2)})`);
    for (const f of Object.values(floors)) f.g.setAttribute('transform', `translate(0 ${(f.d + up(f.i)).toFixed(2)})`);
    for (const { i, cy, e: l } of ties) { l.setAttribute('y1', cy + up(i - 1)); l.setAttribute('y2', cy + up(i)); l.setAttribute('opacity', Math.min(1, e * 3)); }
    for (const a of arrows) arrow(a, ease(span(T, a.t0, a.t0 + a.dt)));
    const k = ease(span(T, 5.3, 6.9)), y = 1950, tip = y - k * (1950 - (345 + 1528 - 2 * gap));
    lift.setAttribute('d', k > 0 ? `M913 ${y}V${tip + 12}H909L917 ${tip - 4}L925 ${tip + 12}H921V${y}Z` : '');
  }
  function tick(now) { T += Math.min((now - last) / 1000, .05); last = now; paint(); id = T < END ? requestAnimationFrame(tick) : 0; }
  new IntersectionObserver(([e], o) => { if (!e.isIntersecting) return; o.disconnect();
    Promise.all(order.map(([n]) => load(`kinesis/level-${n}.png`))).then(() => {
      axo.append(svg); axo.classList.add('live'); paint();
      svg.addEventListener('click', () => axo.firstElementChild.click());
      // parte quando il disegno e' bene in vista; uscendo del tutto si richiude, cosi' tornando riparte
      new IntersectionObserver(([v]) => {
        if (v.intersectionRatio >= .55 && !id && T < END) { last = performance.now(); id = requestAnimationFrame(tick); }
        if (!v.isIntersecting) { cancelAnimationFrame(id); id = 0; T = 0; paint(); }
      }, { threshold: [0, .55] }).observe(svg);
    }).catch(() => {});   // se manca un livello resta il disegno fermo
  }, { rootMargin: '1500px' }).observe(axo);
}

/* ---------- disegni a fasi: compaiono una alla volta, da sinistra ---------- */
if (!still) $$('img[data-steps]').forEach(img => {
  const pic = img.parentNode, cut = img.dataset.steps.split(' ').map(Number);
  cut.slice(1).forEach((b, i) => { const c = new Image(); c.className = 'step'; c.alt = ''; c.setAttribute('aria-hidden', 'true'); c.loading = 'lazy'; c.src = img.getAttribute('src'); c.style.cssText = `--a:${cut[i]}%;--b:${100 - b}%;--i:${i}`; pic.append(c); });
  pic.classList.add('steps');
  new IntersectionObserver(([e]) => { if (e.intersectionRatio >= .4) pic.classList.add('go'); else if (!e.isIntersecting) pic.classList.remove('go'); }, { threshold: [0, .4] }).observe(pic);
});

/* ---------- vista aerea: acqua che si muove, barche che dondolano, due vele che passano ---------- */
const air = $('.live-view');
if (air && !still) {
  const AIR = `precision highp float;
uniform sampler2D img, msk, spr; uniform vec2 res; uniform float t; uniform vec4 boat[2]; uniform vec2 dim[2]; uniform float tilt[2];
float h(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
vec4 sail(int i, vec2 P, float flip){
  vec4 b = i == 0 ? boat[0] : boat[1]; vec2 d = i == 0 ? dim[0] : dim[1]; float a = i == 0 ? tilt[0] : tilt[1];
  vec2 q = P - b.xy; if (flip > .5) q.y = -q.y * 1.15 - d.y * .06; q.x += q.y * a;             // b.xy = chiglia
  vec2 l = q + vec2(d.x * .5, d.y * .88); if (l.x < 0. || l.y < 0. || l.x > d.x || l.y > d.y) return vec4(0.);
  vec4 c = texture2D(spr, (l + vec2(i == 0 ? 0. : 80., 0.)) / vec2(160., 120.)); c.a *= b.z; return c; }
void main(){
  vec2 uv = vec2(gl_FragCoord.x, res.y - gl_FragCoord.y) / res, P = uv * vec2(2400., 1350.); vec4 m = texture2D(msk, uv);
  float a = n(P * vec2(.022, .05) + vec2(t * .22, t * .5)) - .5, b = n(P * vec2(.06, .12) + vec2(-t * .45, t * .7)) - .5, g = n(P * .0045 + vec2(t * .05, -t * .03)) - .5;
  vec2 rip = vec2(a * 7. + b * 3., a * 3. + b * 3.) * m.r;
  float f = dot(P, vec2(.0105, .0047)), k = sin(t * 1.05 + f * 6.3) + .5 * sin(t * 1.7 + f * 11.);   // ogni barca ha il suo tempo
  vec2 sway = vec2(k * 1.5, sin(t * .8 + f * 8.) * 1.1) * m.g;
  vec3 c = texture2D(img, (P + rip + sway) / vec2(2400., 1350.)).rgb;
  float l = dot(c, vec3(.3, .6, .1));
  c *= 1. + m.r * (a * .42 + g * .28); c += m.r * smoothstep(.16, .42, l + b * .12) * max(b, 0.) * .22;
  for (int i = 0; i < 2; i++) { vec4 r = sail(i, P + rip * 1.6, 1.); c = mix(c, r.rgb, r.a * .24); }
  for (int i = 0; i < 2; i++) { vec4 s = sail(i, P, 0.); c = mix(c, s.rgb, s.a); }
  gl_FragColor = vec4(c, 1.); }`;
  const cv = document.createElement('canvas'); let gl, u = {}, t = 0, last = 0, raf = 0, seen = false;
  // rotte: [da, verso, fase]. La prima esce dal porticciolo, la seconda arriva dal largo
  const ROUTE = [{ x: 1573, y: 1068, dx: .87, dy: .49, p: 328, fade: 70 }, { x: 2454, y: 756, dx: -.835, dy: .55, p: 237, fade: 1 }], LAP = 1280, KN = 8;
  async function build() {
    let src = ['kinesis/aerial-base.jpg', 'kinesis/aerial-mask.png', 'kinesis/aerial-boats.png'];
    if (location.protocol === 'file:') { await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'kinesis/aerial-local.js'; s.onload = ok; s.onerror = no; document.head.append(s); }); src = AERIAL_LOCAL; }
    const ims = await Promise.all(src.map(load)); gl = cv.getContext('webgl', { alpha: false, antialias: false }); if (!gl) return;
    const p = gl.createProgram();
    for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, AIR]]) { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); gl.attachShader(p, o); }
    gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const k of ['img', 'msk', 'spr', 'res', 't', 'boat', 'dim', 'tilt']) u[k] = gl.getUniformLocation(p, k);
    const tex = ims.map(() => texture(gl));   // texture() lavora sull'unita' 0: prima si creano tutte
    ims.forEach((im, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); });
    gl.uniform1i(u.img, 0); gl.uniform1i(u.msk, 1); gl.uniform1i(u.spr, 2); gl.uniform2fv(u.dim, [73, 104, 59, 92]);
    air.append(cv); size(); new ResizeObserver(size).observe(air); paint(); cv.classList.add('on'); go();
  }
  function size() { const r = Math.min(devicePixelRatio || 1, 2), w = Math.min(2400, Math.round(air.clientWidth * r)), q = Math.round(w * 1350 / 2400); if (cv.width !== w || cv.height !== q) { cv.width = w; cv.height = q; gl.viewport(0, 0, w, q); paint(); } }
  function paint() {
    gl.uniform2f(u.res, cv.width, cv.height); gl.uniform1f(u.t, t);
    gl.uniform4fv(u.boat, ROUTE.flatMap((r, i) => { const s = (r.p + t * KN) % LAP; return [r.x + r.dx * s, r.y + r.dy * s + Math.sin(t * 1.1 + i * 2) * 1.2, Math.min(1, s / r.fade), 0]; }));
    gl.uniform1fv(u.tilt, [Math.sin(t * .9) * .035, Math.sin(t * .8 + 2) * .035]); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function tick(now) { t += Math.min((now - last) / 1000, .05); last = now; paint(); raf = seen ? requestAnimationFrame(tick) : 0; }
  function go() { if (gl && seen && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  new IntersectionObserver(([e], o) => { if (e.isIntersecting) { o.disconnect(); build().catch(e => console.warn('Vista ferma:', e)); } }, { rootMargin: '1200px' }).observe(air);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; go(); }).observe(air);
}

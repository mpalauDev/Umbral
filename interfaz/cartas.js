// Las cartas de elegir una entre varias: se inclinan hacia donde está el ratón, la luz les resbala por encima y al elegir una las demás caen. Estilos, en cartas.css.
// El fondo de cada carta (marco, rayos, purpurina y reflejo) se pinta aquí, en píxeles gordos. Vale para cualquier ventana de ui.modal con botones .card dentro de .cards; su color sale de --c.
import { confeti, quieto } from './festejos.js';

const PASO = 3, GRADOS = 17, tope = v => Math.max(0, Math.min(1, v)), sigue = (a, b, dt, v) => a + (b - a) * (1 - Math.exp(-v * dt));
const TRAMA = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16); // la trama de puntos que hace los degradados
const azarDe = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }, mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const NOCHE = [24, 13, 34], TINTA = [12, 6, 18], IRIS = [[255, 154, 216], [255, 224, 138], [156, 240, 124], [138, 240, 220], [184, 150, 240]];
let prueba; const color = c => { prueba ||= document.createElement('canvas').getContext('2d', { willReadFrequently: true }); prueba.fillStyle = '#ffd45a'; prueba.fillStyle = c.trim() || '#ffd45a'; prueba.fillRect(0, 0, 1, 1); return [...prueba.getImageData(0, 0, 1, 1).data].slice(0, 3); };

// Lo que no cambia: marco con esquinas comidas, tachuelas, fondo degradado y rayos que salen del dibujo (cx, cy). marco dice qué píxeles son metal: ahí la luz pega más
function base(W, H, c, cx, cy) {
  const d = new Uint8ClampedArray(W * H * 4), marco = new Uint8Array(W * H), claro = mezcla(c, [255, 255, 255], .55), hondo = mezcla(c, NOCHE, .6), pon = (i, q) => { d[i * 4] = q[0]; d[i * 4 + 1] = q[1]; d[i * 4 + 2] = q[2]; d[i * 4 + 3] = 255; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, a = Math.min(x, W - 1 - x), b = Math.min(y, H - 1 - y), m = Math.min(a, b), t = TRAMA[(y & 3) * 4 + (x & 3)];
    if (a + b < 3) continue; // esquina
    if (!m || a + b === 3) { pon(i, TINTA); continue; }
    if (m < 3) { const luz = y === b && b <= a || x === a && a < b; pon(i, m === 1 ? luz ? claro : hondo : luz ? c : mezcla(c, NOCHE, .35)); marco[i] = 1; continue; }
    if (a < 7 && b < 7) { pon(i, a === 6 || b === 6 ? TINTA : a + b < 8 ? claro : c); marco[i] = 1; continue; }
    if (m === 3) { pon(i, TINTA); continue; }
    const X = x - cx, Y = y - cy, r = Math.hypot(X, Y), rayo = Math.sin(Math.atan2(Y, X) * 10) > .1 ? .16 : 0, k = .1 + .5 * Math.max(0, 1 - r / (W * .62)) + rayo * Math.max(0, 1 - r / (W * .95)) + .1 * (y / H);
    pon(i, mezcla(NOCHE, c, Math.floor(k * 10 + t) / 10 * .8));
  }
  return { d, marco };
}

// La luz: un foco bajo el puntero, dos franjas en diagonal que cruzan la carta según se inclina y purpurina que se enciende a ratos. mx, my: de 0 a 1; f: fuerza; barre: por dónde va el destello suelto, o -1
function ilumina(k, mx, my, f, barre) {
  const { W, H, fondo: { d, marco }, img } = k, o = img.data, fx = mx * W, fy = my * H, R = W * .75, giro = mx * 5 + my * 4; o.set(d);
  if (f > .01 || barre >= 0) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, j = i * 4; if (!d[j + 3] || d[j] === TINTA[0] && d[j + 1] === TINTA[1]) continue;
    const u = (x + y * .5) / (W + H * .5), t = TRAMA[(y & 3) * 4 + (x & 3)], p = Math.abs(u - (.12 + .76 * mx)), q = Math.abs(u - (.95 - .8 * my)), r = Math.hypot(x - fx, y - fy) / R;
    let L = f * (.5 * Math.max(0, 1 - r) ** 1.4 + .4 * Math.max(0, 1 - p / .13) + .26 * Math.max(0, 1 - q / .06)), iris = f * .34 * Math.max(0, 1 - Math.abs(p - .17) / .11); if (barre >= 0) L += .6 * Math.max(0, 1 - Math.abs(u - barre) / .07);
    if (marco[i]) L *= 1.9; L = Math.floor(L * 6 + t) / 6; iris = Math.floor(iris * 7 + t) / 7;
    const z = azarDe(x, y); if (z > .982 && f > .1 && Math.sin(z * 9000 + giro * 3) > .55) L += .75 * f;
    if (iris) { const s = IRIS[((u * 14 + giro) % 5 + 5) % 5 | 0]; for (let n = 0; n < 3; n++) o[j + n] += (s[n] - o[j + n]) * Math.min(.6, iris); }
    if (L) { const n = Math.min(marco[i] ? .92 : .62, L); o[j] += (255 - o[j]) * n; o[j + 1] += (250 - o[j + 1]) * n; o[j + 2] += (232 - o[j + 2]) * n; }
  }
  k.x.putImageData(img, 0, 0);
}

// m: la ventana recién abierta. Devuelve gana(botón), que se llama al elegir y dice cuántos milisegundos tarda en irse, o null si no hay cartas
export function animaCartas(m) {
  const caja = m.querySelector('.cards:not(.ol)'), B = caja ? [...caja.querySelectorAll(':scope>button.card')] : []; if (B.length < 2) return null;
  const fijo = quieto(); m.classList.add('c3m'); let foco = null, cerca = null, elegida = null, t = 0, tg = 0, antes = performance.now();
  const L = B.map((e, i) => { const cv = document.createElement('canvas'), som = document.createElement('i'); cv.className = 'lz'; som.className = 'som'; e.prepend(som, cv); e.classList.add('c3'); return { e, i, cv, x: cv.getContext('2d'), W: 0, H: 0, mx: .5, my: .5, rx: 0, ry: 0, on: 0, viva: false, sucia: true }; });
  const mide = k => {
    const e = k.e, W = Math.max(16, Math.round(e.offsetWidth / PASO)), H = Math.max(16, Math.round(e.offsetHeight / PASO)); if (W === k.W && H === k.H) return;
    const d = e.querySelector(':scope>.gira,:scope>.hal,:scope>.ic,:scope>.art,:scope>.pp'), cx = d ? (d.offsetLeft + d.offsetWidth / 2) / PASO : W / 2, cy = d ? (d.offsetTop + d.offsetHeight / 2) / PASO : H * .3;
    k.cv.width = k.W = W; k.cv.height = k.H = H; k.img = k.x.createImageData(W, H); k.fondo = base(W, H, color(getComputedStyle(e).getPropertyValue('--c')), cx, cy); k.sucia = true;
  };
  // Se mira contra el hueco de la carta, no contra la carta inclinada: así no tiembla en los bordes
  const mueve = ev => { const r = caja.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; cerca = [x, y]; foco = null; for (const k of L) { const e = k.e; k.px = (x - e.offsetLeft) / e.offsetWidth; k.py = (y - e.offsetTop) / e.offsetHeight; if (!e.disabled && k.px >= 0 && k.px <= 1 && k.py >= 0 && k.py <= 1) foco = k; } };
  const fuera = () => { foco = cerca = null; }; m.addEventListener('pointermove', mueve); m.addEventListener('pointerdown', mueve); m.addEventListener('pointerleave', fuera); m.addEventListener('pointercancel', fuera); m.addEventListener('pointerup', ev => { if (ev.pointerType !== 'mouse') fuera(); });
  // El giro de la ruleta de cofre.js deja fija su última postura: al acabar se quita, para que la carta vuelva a moverse
  caja.addEventListener('animationend', ev => { if (ev.animationName === 'cobl') ev.target.classList.remove('sale'); });
  const cuadro = ya => {
    if (!m.isConnected) return; const dt = Math.min(.05, Math.max(0, (ya - antes) / 1000)); antes = ya; t += dt; if (elegida) tg += dt;
    for (const k of L) {
      mide(k); const e = k.e, tecla = !foco && e.matches(':focus-visible'), viva = !elegida && (k === foco || tecla) || k === elegida; if (viva !== k.viva) { k.viva = viva; e.classList.toggle('viva', viva); }
      let x = .5, y = .5; if (k === foco) { x = k.px; y = k.py; } else if (tecla) { x = .5 + .4 * Math.cos(t * 1.8); y = .5 + .35 * Math.sin(t * 1.8); } else if (cerca && foco) { x = .5 + Math.sign(k.px - .5) * .16; y = .5 + (tope(k.py) - .5) * .3; } // las demás miran un poco hacia el puntero
      const v = viva ? 16 : 7; k.mx = sigue(k.mx, x, dt, v); k.my = sigue(k.my, y, dt, v); k.on = sigue(k.on, viva ? 1 : 0, dt, viva ? 14 : 8); if (k.on < .004) k.on = 0;
      const barre = fijo || k.on > .3 || elegida ? -1 : (t - 1.1 - k.i * .16) % 4.2 / .75, b = barre >= 0 && barre <= 1 && t > 1.1 ? barre * 1.3 - .15 : -1, luz = !!k.on || b >= 0; if (luz || k.sucia) { ilumina(k, k.mx, k.my, k.on, b); k.sucia = luz; }
      if (fijo || e.disabled) continue;
      const n = 1 - (1 - tope((t - k.i * .08) / .42)) ** 3, llega = 1 - n, flota = Math.sin(t * 1.7 + k.i * 1.1) * 2.5 * (1 - k.on); let Y = flota - 9 * k.on + llega * 130, S = 1 + .06 * k.on, rx = (.5 - k.my) * GRADOS * 2, ry = (k.mx - .5) * GRADOS * 2 + llega * 80, rz = 0, o = tope(n * 2.5);
      if (elegida === k) { const g = tope(tg / .16); S += .12 * Math.sin(g * Math.PI / 2); rx *= 1 - g; ry *= 1 - g; } else if (elegida) { const g = tope(tg / .24); Y += g * g * 190; rz = (k.i < elegida.i ? -1 : 1) * 14 * g; o *= 1 - g; }
      e.style.transform = `perspective(800px) translateY(${Y.toFixed(2)}px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) scale(${S.toFixed(4)})`; e.style.opacity = o; e.style.setProperty('--z', k.on.toFixed(3)); e.style.setProperty('--dx', `${((.5 - k.mx) * 30 * k.on).toFixed(1)}px`);
    }
    requestAnimationFrame(cuadro);
  };
  L.forEach(mide); requestAnimationFrame(cuadro);
  return b => { const k = L.find(q => q.e === b); if (!k || fijo) return 0; elegida = k; m.classList.add('gana'); b.classList.add('elegida'); const r = b.getBoundingClientRect(), c = getComputedStyle(b).getPropertyValue('--c').trim() || '#ffd45a'; confeti(r.left + r.width / 2, r.top + r.height / 2, 46, [c, '#ffffff', '#ffe08a'], { fuerza: 1.2 }); return 460; };
}

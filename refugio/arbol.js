// El dibujo del árbol de habilidades: el cielo, la fragua del tronco, las ramas, las hojas que salen con cada mejora y las luces de aprender una. Lo mueve refugio/talentos.js; aquí no se decide ni se compra nada.
// Todo va en píxeles de PX. Las medidas del mundo son para una pantalla de 1280 por 720 y se multiplican por u. La raíz está abajo y las cimas arriba.
import { confeti, PX, quieto } from '../interfaz/festejos.js';
import * as S from '../audio/premios.js';

const azar = (a, b) => a + Math.random() * (b - a), tope = v => Math.max(0, Math.min(1, v)), uno = L => L[Math.random() * L.length | 0], suave = k => k * k * (3 - 2 * k), rebote = k => k >= 1 ? 1 : 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
// Azar fijo: el mismo árbol en cada visita
const semilla = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = h + 0x6d2b79f5 | 0; let v = Math.imul(h ^ h >>> 15, 1 | h); v = v + Math.imul(v ^ v >>> 7, 61 | v) ^ v; return ((v ^ v >>> 14) >>> 0) / 4294967296; }; };
const mezcla = (a, b, k) => { const n = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), A = n(a), B = n(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join(''); };
const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };

export const ANCHO = 1280, ALTO = 720;
const CX = ANCHO / 2, RAIZ = 480, FILA = 60, COL = 57, SUELO = 594, BOCA = [CX, 556];
const APAGADAS = ['#1c1130', '#261840', '#31204f', '#3b2a5c'];
const hojasDe = c => [mezcla(c, '#12081c', .74), mezcla(c, '#1c0c28', .5), mezcla(c, '#1c0c28', .2), mezcla(c, '#ffffff', .45)];

/** Dónde cae cada habilidad, en medidas del mundo. suelta: cada rama se mira sola (móvil) y las raíces van más separadas */
export function sitios(K, suelta) {
  const P = {}; for (const t of K.lista) {
    const j = K.ramas.findIndex(r => r.id === t.rama), s = j - (K.ramas.length - 1) / 2, r = semilla(t.id), dx = (t.x - 3) * COL * (.88 + .02 * t.y), abre = suelta ? 330 + 70 * Math.min(1, t.y / 2) : [225, 330, 398][Math.min(2, t.y)], junto = t.x === 3 && K.lista.some(q => q.rama === t.rama && q.y === t.y && Math.abs(q.x - 3) === 1);
    P[t.id] = [CX + s * abre + dx + Math.sin(t.y * 1.25 + j * 2.1) * (t.y > 1 ? 11 : 0) + (r() - .5) * 11, RAIZ - t.y * FILA + (dx / 162) ** 2 * 20 + s * dx * .1 + (r() - .5) * 14 - (junto ? 19 : 0) + (t.y ? 0 : 7)];
  } return P;
}
export const centroRama = (K, j) => CX + (j - (K.ramas.length - 1) / 2) * 400;

// ---------- medallones: una silueta por rama; las cimas, más grandes y con puntas
const FORMAS = [(x, y) => Math.max(Math.abs(x), Math.abs(y), (Math.abs(x) + Math.abs(y)) * .72), (x, y) => y < 0 ? Math.max(Math.abs(x) * 1.03, -y * 1.06) : Math.max(Math.abs(x) * 1.03 + y * y * .42, y), (x, y) => Math.hypot(x, y)];
const memo = {};
/** clase: cerrado, falta (abierto, sin ceniza), alcanza, tiene o lleno. Devuelve [dirección, lado en píxeles] */
export function medallon(j, color, clase, cima, raiz) {
  const k = [j, color, clase, cima, raiz].join(); if (memo[k]) return memo[k]; const lado = cima ? 33 : raiz ? 27 : 23, R = (cima ? 23 : lado) / 2 - .5, m = (lado - 1) / 2, F = FORMAS[j % FORMAS.length], [c, x] = lienzo(lado, lado);
  const Q = { cerrado: ['#150c22', '#1e1330', '#251a3a', '#40305a'], falta: ['#1a0f29', '#251739', '#30204a', mezcla(color, '#2a1a40', .5)], alcanza: [mezcla(color, '#150a20', .85), mezcla(color, '#1c0f2a', .74), mezcla(color, '#1c0f2a', .6), color], tiene: [mezcla(color, '#2a0c28', .68), mezcla(color, '#2a0c28', .44), mezcla(color, '#2a0c28', .22), mezcla(color, '#ffffff', .25)], lleno: [mezcla(color, '#3a0c20', .5), mezcla(color, '#3a0c20', .22), color, '#ffefb0'] }[clase];
  const d = (X, Y) => { const a = (X - m) / R, b = (Y - m) / R; if (!cima) return F(a, b); const n = Math.atan2(b, a), p = Math.abs(((n / Math.PI * 4 + 8.5) % 1) - .5) * 2; return Math.hypot(a, b) / (1.02 + .36 * p ** 2); };
  for (let Y = 0; Y < lado; Y++) for (let X = 0; X < lado; X++) { const v = d(X, Y); if (v > 1.02) continue; const f = 1 / R, luz = (X + Y - 2 * m) / (2 * R); x.fillStyle = v > 1.02 - f ? '#0a0510' : v > 1.02 - f * 3 ? luz > .35 ? mezcla(Q[3], '#1c0f2a', .35) : Q[3] : v > 1.02 - f * 4 ? Q[0] : luz < -.3 ? Q[2] : luz < .28 ? Q[1] : Q[0]; x.fillRect(X, Y, 1, 1); }
  if (clase === 'tiene' || clase === 'lleno') { x.fillStyle = '#ffffff'; const a = Math.round(m - R * .5); x.globalAlpha = .75; x.fillRect(a, a - 1, 3, 1); x.fillRect(a - 1, a, 1, 2); }
  return memo[k] = [c.toDataURL(), lado];
}

// ---------- la escena
/** D: { K, color(j), nivel(id), abierta(id) } leen el estado de la partida. Devuelve lo que la pantalla necesita para moverla */
export function escenaArbol(cv, D) {
  const { K } = D, x = cv.getContext('2d'), fija = quieto(), T = id => K.lista.find(t => t.id === id), de = t => K.ramas.findIndex(r => r.id === t.rama), total = K.ramas.map(r => K.lista.reduce((s, t) => s + (t.rama === r.id ? t.costes.length : 0), 0));
  let W = 0, H = 0, u = 1, P = {}, cam = [0, 0], t = 0, vivo = true, golpe = 0, blanco = 0, brota = fija ? 9 : 0, L = [], ondas = [], pulsos = [], rayos = [], tareas = [], prox = 0, fondo, corteza, savia, copa, caminos = [], hojas = {}, vis = {}, crece = {}, raton = [0, 0], elegido = null;
  const q = v => v * u / PX, ver = ([a, b]) => [q(a) - cam[0], q(b) - cam[1]];
  const chispa = (X, Y, vx, vy, c, vida, o = {}) => { if (L.length < 520) L.push({ x: X, y: Y, vx, vy, c, vida, t: 0, g: 0, r: 1, ...o }); };

  // Un camino por cada «tras»: una curva que sale hacia arriba de una y entra por debajo en la otra
  const curva = ([ax, ay], [bx, by], n = 26) => { const d = (ay - by) * .55; return Array.from({ length: n + 1 }, (_, i) => { const k = i / n, m = 1 - k; return [m * m * m * ax + 3 * m * m * k * ax + 3 * m * k * k * bx + k * k * k * bx, m * m * m * ay + 3 * m * m * k * (ay - d) + 3 * m * k * k * (by + d) + k * k * k * by]; }); };
  const tronco = [CX, 531];
  function trama() {
    caminos = []; for (const s of K.lista) { const b = P[s.id], j = de(s); if (!s.tras) { const lado = Math.sign(b[0] - CX), a = [tronco[0] + lado * 20, tronco[1] + (lado ? 8 : 0)], Q = lado ? Array.from({ length: 35 }, (_, i) => { const k = i / 34, m = 1 - k, c = [a[0] + (b[0] - a[0]) * .62, a[1] - 6]; return [m * m * a[0] + 2 * m * k * c[0] + k * k * b[0], m * m * a[1] + 2 * m * k * c[1] + k * k * b[1]]; }) : curva(a, b, 16); caminos.push({ de: null, a: s, j, Q, g: [30, 15] }); } for (const id of s.tras ?? []) caminos.push({ de: T(id), a: s, j, Q: curva(P[id], b), g: [Math.max(6, 15 - s.y * 1.7), Math.max(5, 13.5 - s.y * 1.7)] }); }
  }
  // Una rama de madera: contorno, cuerpo y luz por arriba a la izquierda
  const madera = (c, Q, [g0, g1], tonos, r) => { const N = Q.length - 1; [[1, tonos[0], 0], [0, tonos[1], 0], [-.42, tonos[2], -1]].forEach(([mas, col, dx]) => { c.fillStyle = col; for (let i = 0; i < N; i++) for (let h = 0; h < 5; h++) { const k = (i + h / 5) / N, X = q(Q[i][0] + (Q[i + 1][0] - Q[i][0]) * h / 5), Y = q(Q[i][1] + (Q[i + 1][1] - Q[i][1]) * h / 5), g = q(g0 + (g1 - g0) * k) / 2, R = mas === 1 ? g + 1 : mas ? g * .45 : g; if (mas < 0 && r() < .3) continue; const s = Math.max(1, Math.round(R * 2)); c.fillRect(Math.round(X - s / 2 + dx * g * .4), Math.round(Y - s / 2 + dx * g * .4), s, s); } }); };
  const mata = (R, tonos, r) => { const [c, y] = lienzo(R * 2 + 6, R * 1.7 + 6), n = R * R * .62 | 0, H = c.height; for (const pasada of [0, 1]) for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R, X = R + 3 + Math.cos(a) * d, Y = H / 2 + Math.sin(a) * d * .78, l = (Math.cos(a) * -.35 + Math.sin(a) * -.9) * d / R + (r() - .5) * .8, s = 2 + (r() * 2 | 0); y.fillStyle = pasada ? tonos[l > .72 ? 3 : l > .12 ? 2 : l > -.45 ? 1 : 0] : tonos[0]; if (pasada && r() < .25) continue; y.fillRect(X | 0, (Y | 0) + (pasada ? 0 : 1), s, pasada ? 1 + (s > 2) : 2); } return c; };

  function cielo() {
    const [c, y] = lienzo(W + 40, H), r = semilla('cielo'), B = ['#0b0617', '#10081f', '#170b2a', '#200f36', '#2c1442', '#3b1a4b', '#4d2250'], w = c.width, paso = H / B.length;
    for (let Y = 0; Y < H; Y++) { const k = Math.min(B.length - 1, Y / paso), i = k | 0, f = k - i; y.fillStyle = B[i]; y.fillRect(0, Y, w, 1); if (f > .5 && i + 1 < B.length) { y.fillStyle = B[i + 1]; for (let X = (Y % 2) * 2; X < w; X += f > .8 ? 2 : 4) y.fillRect(X, Y, 1, 1); } }
    const lx = w / 2, ly = H * .36, R = Math.min(W * .3, H * .42); for (const [m, col] of [[1.16, '#24123c'], [1.07, '#2f1849'], [1, '#442459'], [.9, '#53305f']]) { y.fillStyle = col; const Q = R * m; for (let Y = -Q | 0; Y < Q; Y++) { const a = Math.sqrt(Math.max(0, Q * Q - Y * Y)) | 0; y.fillRect(lx - a, ly + Y, a * 2, 1); } }
    y.fillStyle = '#49295c'; for (let i = 0; i < 11; i++) { const a = r() * 6.283, d = r() * R * .72, m = 2 + r() * R * .13; y.beginPath(); y.ellipse(lx + Math.cos(a) * d, ly + Math.sin(a) * d, m, m * .8, 0, 0, 6.283); y.fill(); }
    for (const [base, alto, col] of [[.86, .13, '#24123a'], [.93, .11, '#190c2a']]) { y.fillStyle = col; let a = r() * 9; for (let X = 0; X < w; X++) { a += .035; const h = (Math.sin(a) + Math.sin(a * 2.7 + 1) * .5 + 1.5) / 3 * alto * H + (r() < .3 ? 1 : 0); y.fillRect(X, H * base - h | 0, 1, H); } }
    fondo = { c, E: Array.from({ length: 90 }, () => [r() * w, r() * H * .75, r() * 6.283, .5 + r() * 2.2, r() < .15]) };
  }
  function planta() {
    const w = q(ANCHO), h = Math.max(q(ALTO), H + 2), r = semilla('corteza'), madr = ['#0d0614', '#3a2140', '#64395a']; let y; [corteza, y] = lienzo(w, h); [copa] = [lienzo(w, h)[0]]; const z = copa.getContext('2d');
    // La copa dormida: hojas oscuras donde todavía no has invertido
    for (const s of K.lista) { const a = P[s.id], R = q(s.cima ? 62 : 54), m = mata(R, APAGADAS, semilla('c' + s.id)); z.drawImage(m, q(a[0]) - m.width / 2 | 0, q(a[1] - 6) - m.height / 2 | 0); }
    // El montículo y las raíces
    const suelo = q(SUELO); for (let X = 0; X < w; X++) { const k = (X - w / 2) / (w / 2), Y = suelo + (k * k * 34 + Math.sin(X * .13) * 1.4 + Math.sin(X * .041) * 2.5) * u / PX * 1.6 | 0; y.fillStyle = '#0d0716'; y.fillRect(X, Y - 1, 1, h); y.fillStyle = Math.abs(k) < .32 ? '#5a3a48' : '#33204a'; y.fillRect(X, Y, 1, 1); y.fillStyle = '#23153a'; y.fillRect(X, Y + 1, 1, 3); y.fillStyle = '#180d28'; y.fillRect(X, Y + 4, 1, h); if (r() < .3) { y.fillStyle = r() < .5 ? '#3b2a5c' : '#4b3570'; y.fillRect(X, Y - 1 - (r() * 3 | 0), 1, 3); } }
    for (const [lx, ly] of [[-150, 30], [-92, 44], [96, 42], [158, 28], [-46, 52], [50, 54]]) { const a = [CX + Math.sign(lx) * 26, SUELO - 22], b = [CX + lx, SUELO + ly * .45]; madera(y, Array.from({ length: 20 }, (_, i) => { const k = i / 19; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k ** 2.2]; }), [26, 5], madr, r); }
    for (const c of caminos) if (c.de) madera(y, c.Q, c.g, madr, r); for (const c of caminos) if (!c.de) madera(y, c.Q, c.g, madr, r);
    // El tronco, con vetas, y la boca de la fragua
    const y0 = q(517) | 0, y1 = q(SUELO + 10) | 0; for (let Y = y0; Y < y1; Y++) { const k = (Y - y0) / (y1 - y0), a = q(30 + 9 * k + 34 * k ** 4 + 12 * (1 - k) ** 3) | 0, m = w / 2 | 0; for (let X = -a; X <= a; X++) { const v = X / a, veta = Math.sin(X * 1.7 + Math.sin(Y * .16) * 1.6) > .55; y.fillStyle = Math.abs(X) === a ? madr[0] : veta ? v < -.2 ? '#4b2a4c' : '#26142f' : v < -.45 ? madr[2] : v < .35 ? '#4a2a4a' : madr[1]; y.fillRect(m + X, Y, 1, 1); } }
    const [bx, by] = BOCA.map(q); for (const [m, col] of [[1.25, '#0d0614'], [1, '#c8963c'], [.82, '#6b3a12'], [.72, '#2a0c10']]) { y.fillStyle = col; const R = q(23) * m; for (let Y = -R * 1.15 | 0; Y < R * .95; Y++) { const a = Y > 0 ? R : Math.sqrt(Math.max(0, R * R - (Y / 1.15) ** 2)); y.fillRect(Math.round(bx - a), Math.round(by + Y), Math.round(a * 2), 1); } }
  }
  // Lo que ya es tuyo: la savia de los caminos encendidos y las hojas de cada habilidad
  function enciende() {
    let y; [savia, y] = lienzo(corteza.width, corteza.height); for (const c of caminos) { c.si = vis[c.a.id] > 0 && (!c.de || vis[c.de.id] > 0); c.va = !c.si && !vis[c.a.id] && c.de && vis[c.de.id] > 0; if (!c.si) continue; const col = D.color(c.j), g = c.g[1] * .5; madera(y, c.Q, [Math.min(c.g[0] * .5, g + 5), g], [mezcla(col, '#2a0c28', .45), col, mezcla(col, '#ffffff', .65)], () => .9); }
    for (const s of K.lista) { const n = vis[s.id], max = s.costes.length, k = `${n}`; if (!n) delete hojas[s.id]; else if (hojas[s.id]?.k !== k) { const R = q((s.cima ? 58 : 34) + 22 * n / max); hojas[s.id] = { k, m: mata(R, hojasDe(D.color(de(s))), semilla('h' + s.id)), f: semilla(s.id)() * 6.283 }; } }
  }
  const lee = () => { for (const s of K.lista) vis[s.id] = D.nivel(s.id); };

  function mide(w, h, escala, suelta) { const antes = [W, H, u, suelta].join(); W = Math.ceil(w / PX); H = Math.ceil(h / PX); u = escala; if (antes === [W, H, u, mide.s].join() && fondo) return; mide.s = suelta; cv.width = W; cv.height = H; P = sitios(K, suelta); trama(); cielo(); planta(); hojas = {}; lee(); enciende(); }

  // ---------- dibujos sueltos
  const estrella = (X, Y, r, c) => { x.fillStyle = c; X |= 0; Y |= 0; x.fillRect(X - r, Y, r * 2 + 1, 1); x.fillRect(X, Y - r, 1, r * 2 + 1); if (r > 1) { x.fillRect(X - 1, Y - 1, 3, 3); x.fillStyle = '#fff'; x.fillRect(X, Y - 1, 1, 3); x.fillRect(X - 1, Y, 3, 1); } };
  const halo = (X, Y, R, c, f) => { if (f <= 0) return; const G = x.createRadialGradient(X, Y, 0, X, Y, R); G.addColorStop(0, c); G.addColorStop(.45, c + '66'); G.addColorStop(1, c + '00'); x.globalAlpha = Math.min(1, f); x.fillStyle = G; x.fillRect(X - R, Y - R, R * 2, R * 2); x.globalAlpha = 1; };
  const haces = (X, Y, n, giro, ancho, R, f, c) => { const G = x.createRadialGradient(X, Y, 2, X, Y, R); G.addColorStop(0, c); G.addColorStop(1, c + '00'); x.fillStyle = G; for (let i = 0; i < n; i++) { const a = giro + i / n * 6.283; x.globalAlpha = f * (i % 2 ? .55 : 1); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a - ancho) * R, Y + Math.sin(a - ancho) * R); x.lineTo(X + Math.cos(a + ancho) * R, Y + Math.sin(a + ancho) * R); x.fill(); } x.globalAlpha = 1; };
  const punto = (Q, k) => { const v = tope(k) * (Q.length - 1), i = Math.min(Q.length - 2, v | 0), f = v - i; return [q(Q[i][0] + (Q[i + 1][0] - Q[i][0]) * f), q(Q[i][1] + (Q[i + 1][1] - Q[i][1]) * f)]; };
  const relampago = ([bx, by], c) => { let X = bx + azar(-60, 60); const Y0 = cam[1] - 4, Q = [[X, Y0]]; for (let i = 1; i <= 8; i++) { const k = i / 8; X += (bx - X) * k * .6 + azar(-11, 11) * (1 - k); Q.push([i === 8 ? bx : X, Y0 + (by - Y0) * k]); } rayos.push({ Q, t: 0, c }); };

  function pinta(dt) {
    golpe = Math.max(0, golpe - dt * 3); blanco = Math.max(0, blanco - dt * 2.4); const s = golpe * 5 * (D.sacude ?? 1), sx = fija ? 0 : azar(-s, s) | 0, sy = fija ? 0 : azar(-s, s) | 0; cv.parentNode.style.setProperty('--sx', `${sx * PX}px`); cv.parentNode.style.setProperty('--sy', `${sy * PX}px`);
    const ox = Math.round(-cam[0]) + sx, oy = Math.round(-cam[1]) + sy, sale = tope(brota / .8); x.globalAlpha = 1; x.drawImage(fondo.c, -20 + raton[0] * 6 | 0, 0);
    for (const [X, Y, f, v, g] of fondo.E) { const b = Math.sin(t * v + f); if (b < -.3) continue; x.fillStyle = b > .6 ? '#fff3e0' : '#9a86c4'; const a = X - 20 + raton[0] * 6 | 0; x.fillRect(a, Y | 0, 1, 1); if (g && b > .5) { x.fillRect(a - 1, Y | 0, 3, 1); x.fillRect(a, (Y | 0) - 1, 1, 3); } }
    x.save(); x.translate(ox, oy); x.globalCompositeOperation = 'lighter';
    // Cuanto más inviertes en una rama, más ilumina el cielo detrás; con su cima, salen haces
    K.ramas.forEach((r, j) => { const n = K.lista.reduce((v, k) => v + (k.rama === r.id ? vis[k.id] : 0), 0) / total[j], X = q(centroRama(K, j)), Y = q(255), c = D.color(j); halo(X, Y, q(270), c, (.05 + .3 * Math.sqrt(n)) * sale); const top = K.lista.find(k => k.rama === r.id && k.cima && vis[k.id]); if (top) { const [a, b] = P[top.id].map(q); haces(a, b, 11, t * .12, .1, q(430), .38, c); } });
    x.globalCompositeOperation = 'source-over';
    // Crece desde el suelo al abrir la pantalla
    const cor = suave(sale), y0 = corteza.height * (1 - cor) | 0, alto = corteza.height - y0; x.globalAlpha = sale; x.drawImage(copa, Math.sin(t * .7) | 0, 0); x.globalAlpha = 1;
    for (const k of K.lista) { const h = hojas[k.id]; if (!h) continue; const e = rebote(tope((brota - .35 - k.y * .08) / .4)) * (crece[k.id] === undefined ? 1 : .55 + .45 * rebote(tope(crece[k.id] / .45))); if (crece[k.id] !== undefined && (crece[k.id] += dt) > .5) delete crece[k.id]; if (e <= .02) continue; const [a, b] = P[k.id], w = h.m.width * e, l = h.m.height * e; x.drawImage(h.m, q(a) - w / 2 + Math.sin(t * 1.1 + h.f) * 1.3 | 0, q(b - 7) - l / 2 + Math.sin(t * .8 + h.f * 2) * .8 | 0, w | 0, l | 0); }
    if (alto > 0) { x.drawImage(corteza, 0, y0, corteza.width, alto, 0, y0, corteza.width, alto); x.drawImage(savia, 0, y0, corteza.width, alto, 0, y0, corteza.width, alto); }
    x.globalCompositeOperation = 'lighter';
    // El fuego de la fragua
    { const [a, b] = BOCA.map(q), f = .8 + .12 * Math.sin(t * 9) + .08 * Math.sin(t * 23); halo(a, b, q(130) * f, '#ff7a2e', .5 * sale); halo(a, b, q(34), '#ffd45a', .8 * f * sale); if (!fija && Math.random() < dt * 14) chispa(a + azar(-5, 5), b, azar(-6, 6), azar(-34, -14), uno(['#ffd45a', '#ff8a3c', '#ff5a2e']), azar(.5, 1.4), { r: 0, s: 6 }); }
    // La savia corre por lo que ya has aprendido; por lo que puedes abrir solo asoman motas
    if (!fija && brota > 1) for (const c of caminos) { if (!c.si && !c.va) continue; const col = D.color(c.j), n = c.si ? 2 : 1; for (let i = 0; i < n; i++) { const k = (t * (c.si ? .55 : .3) + i / n + c.a.x * .13) % 1, [a, b] = punto(c.Q, k); x.globalAlpha = c.si ? 1 : .7 * Math.sin(k * Math.PI); x.fillStyle = c.si ? '#ffffff' : col; x.fillRect(a | 0, b | 0, c.si ? 2 : 1, c.si ? 2 : 1); if (c.si) halo(a, b, 6, col, .55); } x.globalAlpha = 1; }
    for (const k of K.lista) { const n = vis[k.id], [a, b] = P[k.id].map(q), c = D.color(de(k)); if (brota < .5 + k.y * .08) continue; if (n && n === k.costes.length) haces(a, b, k.cima ? 12 : 6, t * (k.cima ? .5 : .35) + k.x, k.cima ? .14 : .2, q(k.cima ? 74 : 43), .75, k.cima ? '#ffefb0' : c); else if (n) halo(a, b, q(38), c, .5); else if (D.alcanza(k.id)) halo(a, b, q(40) * (1 + .12 * Math.sin(t * 3.4 + k.x)), c, .5 + .3 * Math.sin(t * 3.4 + k.x)); if (k === elegido) halo(a, b, q(46), '#fff3e0', .3); }
    pulsos = pulsos.filter(p => { p.t += dt; const k = p.t / p.d; if (k < 0) return true; if (k >= 1) return false; for (let i = 0; i < 9; i++) { const [a, b] = punto(p.Q, k - i * .018); halo(a, b, (p.f ?? 1) * (9 - i * .7), p.c, .8 - i * .08); if (i < 3) { x.fillStyle = '#fff'; x.fillRect((a | 0) - 1, (b | 0) - 1, 3, 3); } } const [a, b] = punto(p.Q, k); if (Math.random() < dt * 60) chispa(a, b, azar(-26, 26), azar(-26, 26), uno([p.c, '#ffffff']), azar(.2, .5)); return true; });
    x.globalCompositeOperation = 'source-over';
    ondas = ondas.filter(o => { o.t += dt; const k = o.t / o.d; if (k >= 1) return false; if (k < 0) return true; x.strokeStyle = o.c; x.globalAlpha = 1 - k; x.lineWidth = Math.max(1, (o.w ?? 4) * (1 - k)); x.beginPath(); x.arc(o.x, o.y, o.r * (1 - (1 - k) ** 3), 0, 6.283); x.stroke(); x.globalAlpha = 1; return true; });
    rayos = rayos.filter(r => { r.t += dt; if (r.t > .3) return false; for (const [c, f] of [[r.c, 4], ['#ffffff', 2]]) { x.fillStyle = c; x.globalAlpha = (1 - r.t / .3) * (f > 2 ? .5 : 1); for (let i = 1; i < r.Q.length; i++) { const [a, b] = r.Q[i - 1], [m, l] = r.Q[i], n = Math.max(1, Math.abs(m - a), Math.abs(l - b)) | 0; for (let h = 0; h <= n; h++) x.fillRect(a + (m - a) * h / n | 0, b + (l - b) * h / n | 0, f, f); } } x.globalAlpha = 1; return true; });
    // Lo que flota siempre: ascuas en la primera rama, polen en la segunda y hojas al viento en la tercera, más cuanto más crecen
    if (!fija) K.ramas.forEach((r, j) => { const n = K.lista.reduce((v, k) => v + (k.rama === r.id ? vis[k.id] : 0), 0) / total[j]; if (Math.random() > dt * (1 + 12 * Math.sqrt(n))) return; const X = q(centroRama(K, j) + azar(-190, 190)), Y = q(azar(110, 470)), c = D.color(j), cl = mezcla(c, '#ffffff', .4); if (j % 3 === 0) chispa(X, Y, azar(-5, 5), azar(-22, -9), uno([c, cl]), azar(1.5, 3), { r: 0, s: 7 }); else if (j % 3 === 1) chispa(X, Y, azar(-4, 4), azar(-3, 5), uno([c, cl]), azar(1.8, 3.4), { r: 0, s: 5, nace: 1 }); else chispa(X, Y, azar(8, 22), azar(5, 14), uno([c, cl]), azar(1.8, 3.2), { r: 0, s: 12, hoja: 1 }); });
    L = L.filter(p => { p.t += dt; if (p.t < 0) return true; if (p.t > p.vida) { p.fin?.(); return false; } if (p.a) { const k = p.t / p.vida, e = k * k * (3 - 2 * k), m = 1 - e; p.x = m * m * p.x0 + 2 * m * e * p.cx + e * e * p.a[0]; p.y = m * m * p.y0 + 2 * m * e * p.cy + e * e * p.a[1]; x.fillStyle = '#6b3a12'; x.fillRect((p.x | 0) - 2, (p.y | 0) - 2, 5, 5); x.fillStyle = '#ffc94a'; x.fillRect((p.x | 0) - 1, (p.y | 0) - 2, 3, 5); x.fillRect((p.x | 0) - 2, (p.y | 0) - 1, 5, 3); x.fillStyle = '#fff3b0'; x.fillRect((p.x | 0) - 1, (p.y | 0) - 1, 2, 2); return true; } p.vy += p.g * dt; if (p.roza) { p.vx *= Math.exp(-p.roza * dt); p.vy *= Math.exp(-p.roza * dt); } p.x += (p.vx + (p.s ? Math.sin(p.t * 3 + p.y * .1) * p.s : 0)) * dt; p.y += p.vy * dt; const k = p.t / p.vida; if (k > .7 && (p.t * 22 | 0) % 2) return true; if (p.hoja) { x.fillStyle = p.c; const f = Math.cos(p.t * 5 + p.vida * 9) > 0; x.fillRect(p.x | 0, p.y | 0, f ? 3 : 2, f ? 1 : 2); } else estrella(p.x, p.y, p.r, p.c); return true; });
    x.restore(); if (blanco > 0) { x.fillStyle = `rgba(255,250,232,${Math.min(.85, blanco)})`; x.fillRect(0, 0, W, H); }
  }
  const pasa = dt => { t += dt; brota += dt; const Y = tareas.filter(a => (a.t -= dt) <= 0); tareas = tareas.filter(a => a.t > 0); for (const a of Y) a.f(); pinta(dt); };
  let antes = performance.now(); const cuadro = ya => { if (!vivo) return; const dt = Math.min(.05, Math.max(.001, (ya - antes) / 1000)); antes = ya; pasa(dt); requestAnimationFrame(cuadro); };
  const tras = (s, f) => { if (fija) f(); else tareas.push({ t: s, f }); };

  const estalla = ([X, Y], c, n, f = 1) => { for (let i = 0; i < n; i++) { const a = azar(0, 6.283), v = azar(30, 150) * f; chispa(X, Y, Math.cos(a) * v, Math.sin(a) * v, uno([c, c, '#ffffff', '#ffe08a']), azar(.35, .95), { r: azar(0, 3.4) | 0, roza: 3.2, g: 50 }); } };
  const deshoja = ([X, Y], c, n) => { const T = hojasDe(c); for (let i = 0; i < n; i++) chispa(X + azar(-13, 13), Y + azar(-10, 8), azar(-34, 34), azar(-46, -4), T[1 + (Math.random() * 3 | 0)], azar(1, 2.4), { g: 48, roza: 1.1, s: 16, hoja: 1 }); };
  // El camino encendido desde la fragua hasta una habilidad, seguido
  const desdeRaiz = id => { const Q = [], visto = new Set(); for (let s = T(id); s && !visto.has(s.id);) { visto.add(s.id); const c = caminos.find(k => k.a === s && (!k.de || vis[k.de.id] > 0)); if (!c) break; Q.unshift(...c.Q); s = c.de; } return Q; };

  if (!fija) requestAnimationFrame(cuadro);
  return {
    mide, sitio: id => P[id].map(v => v * u), centro: ver, redibuja: () => fija && fondo && pinta(0),
    camara(X, Y) { cam = [X / PX, Y / PX]; }, raton(a, b) { raton = [a, b]; }, elige(k) { elegido = k; },
    prisa() { const Y = tareas; tareas = []; for (const a of Y.sort((a, b) => a.t - b.t)) a.f(); },
    // De la bolsa a la habilidad, la luz que sube y el golpe. alGolpe() cambia la pantalla justo en el impacto; abre: las que se abren después
    compra({ id, desde, nivel, max, cima, racha, alGolpe, abre, alAbrir }) {
      const j = de(T(id)), c = D.color(j); if (fija) { S.escalon(Math.min(7, nivel + racha)); lee(); enciende(); alGolpe(); alAbrir(null); return pinta(0); }
      const p = P[id].map(q), o = [desde[0] / PX + cam[0], desde[1] / PX + cam[1]], n = cima ? 26 : 9 + nivel * 2, D0 = cima ? .85 : .42, Q = desdeRaiz(id);
      for (let i = 0; i < n; i++) L.push({ x: o[0], y: o[1], x0: o[0], y0: o[1], cx: (o[0] + p[0]) / 2 + azar(-50, 50), cy: Math.min(o[1], p[1]) + azar(-10, 60), a: p, t: -i * D0 * .4 / n, vida: D0 * .6, c, fin: i % 3 ? null : () => S.moneda(i / 3 | 0) });
      if (Q.length) pulsos.push({ Q, t: 0, d: D0, c, f: cima ? 2 : 1.2 }); for (let i = 0; i < (cima ? 60 : 16); i++) { const a = azar(0, 6.283), r = azar(26, cima ? 90 : 48), v = D0 * azar(.6, 1); chispa(p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r, -Math.cos(a) * r / v, -Math.sin(a) * r / v, c, v, { r: Math.random() * 2 | 0, t: 0 }); }
      if (cima) S.carga(D0);
      tras(D0, () => {
        lee(); crece[id] = 0; enciende(); const gana = nivel === max; golpe = cima ? 1.7 : gana ? .9 : .5; blanco = cima ? .9 : gana ? .22 : 0; estalla(p, c, cima ? 150 : gana ? 60 : 30, cima ? 1.9 : gana ? 1.3 : 1); deshoja(p, c, cima ? 60 : 14 + nivel * 3);
        ondas.push({ x: p[0], y: p[1], t: 0, d: .5, r: cima ? 190 : gana ? 70 : 44, c, w: cima ? 9 : 5 }, { x: p[0], y: p[1], t: -.08, d: .5, r: cima ? 130 : gana ? 46 : 26, c: '#ffffff' });
        if (cima) { S.abreCofre(3); S.fanfarria(true); for (let i = 0; i < 5; i++) tras(i * .13 + .01, () => { relampago(p, c); S.rayo(); }); confeti((p[0] - cam[0]) * PX, (p[1] - cam[1]) * PX, 150, [c, '#ffe08a', '#ffffff'], { fuerza: 1.6 }); for (const s of [.3, .9]) tras(s, () => confeti(0, 0, 70, [c, '#ffe08a', '#ffffff'], { lluvia: true })); for (const k of K.lista) if (k.rama === T(id).rama && vis[k.id] && k.id !== id) tras((T(id).y - k.y) * .09 + .05, () => { crece[k.id] = 0; estalla(P[k.id].map(q), c, 9, .7); }); }
        else { S.escalon(Math.min(9, nivel - 1 + racha)); if (gana) { S.encaja(3 + Math.min(4, racha), true); confeti((p[0] - cam[0]) * PX, (p[1] - cam[1]) * PX, 34, [c, '#ffe08a', '#ffffff'], { fuerza: .9 }); } }
        alGolpe();
        abre.forEach((h, i) => { const k = caminos.find(m => m.a.id === h && m.de?.id === id); if (!k) return; const s = (cima ? .5 : .12) + i * .11; tras(s, () => pulsos.push({ Q: k.Q, t: 0, d: .3, c })); tras(s + .3, () => { const b = P[h].map(q); estalla(b, c, 14, .6); ondas.push({ x: b[0], y: b[1], t: 0, d: .4, r: 24, c }); S.encaja(i + 1); alAbrir(h); }); });
      });
    },
    // Todas las hojas caen y la ceniza vuelve a la bolsa
    reinicia(hasta, llega) {
      if (fija) { lee(); enciende(); llega(1); return pinta(0); } const o = [hasta[0] / PX + cam[0], hasta[1] / PX + cam[1]], T0 = K.lista.filter(k => vis[k.id]), n = T0.length; let van = 0; S.soplo();
      for (const [i, k] of T0.entries()) { const p = P[k.id].map(q), c = D.color(de(k)); deshoja(p, c, 12); for (let h = 0; h < 2; h++) L.push({ x: p[0], y: p[1], x0: p[0], y0: p[1], cx: (o[0] + p[0]) / 2 + azar(-40, 40), cy: p[1] + azar(10, 60), a: o, t: -.15 - i * .5 / n - h * .05, vida: .5, c, fin: h ? null : () => { S.moneda(van++ % 12); llega(van / n); } }); }
      lee(); enciende(); golpe = .6;
    },
    niega(id) { const p = P[id].map(q); golpe = Math.max(golpe, .16); if (!fija) for (let i = 0; i < 6; i++) chispa(p[0], p[1], azar(-40, 40), azar(-30, 10), '#6a5a7a', azar(.2, .4), { g: 90 }); },
    cierra() { vivo = false; }
  };
}

// El pincel de herramientas/pincel.py, escrito para Node: pinta con curvas a ocho veces el tamaño y lo pasa a pixel art de 64x64 con paleta cerrada y contorno. No necesita instalar nada.
// Las medidas van en píxeles del dibujo final. La luz viene de arriba a la izquierda. Lo usa herramientas/gente-akari.mjs.
import { deflateSync } from 'node:zlib';

export const N = 64, S = 8, G = N * S, TINTA = [24, 14, 32];
export const rgb = c => typeof c === 'string' ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : c;
export const mezcla = (a, b, t) => { a = rgb(a); b = rgb(b); return a.map((x, i) => Math.round(x + (b[i] - x) * t)); };
// De la línea al brillo: 0 línea, 1 hondo, 2 sombra, 3 base, 4 luz, 5 brillo
export function rampa(c) { c = rgb(c); const o = (k, t) => mezcla(c.map(x => x * k), [62, 34, 104], t); return [o(.26, .22), o(.5, .2), o(.76, .13), c, mezcla(c, [255, 244, 214], .3), mezcla(c, [255, 252, 240], .62)]; }
// Catmull-Rom. Un punto repetido hace esquina
function curva(P, cerrada, n = 9) {
  const m = P.length, out = [], de = i => cerrada ? P[(i + m) % m] : P[Math.min(m - 1, Math.max(0, i))];
  for (let i = 0; i < (cerrada ? m : m - 1); i++) { const q = [-1, 0, 1, 2].map(k => de(i + k)); for (let s = 0; s < n; s++) { const t = s / n; out.push(q[1].map((_, k) => .5 * (2 * q[1][k] + (q[2][k] - q[0][k]) * t + (2 * q[0][k] - 5 * q[1][k] + 4 * q[2][k] - q[3][k]) * t * t + (3 * q[1][k] - q[0][k] - 3 * q[2][k] + q[3][k]) * t ** 3))); } }
  return cerrada ? out : [...out, P[m - 1]];
}
const vacia = () => new Uint8Array(G * G);
function corre(m, dx, dy) { dx = Math.round(dx * S); dy = Math.round(dy * S); const r = vacia(); for (let y = Math.max(0, dy); y < Math.min(G, G + dy); y++) for (let x = Math.max(0, dx); x < Math.min(G, G + dx); x++) r[y * G + x] = m[(y - dy) * G + x - dx]; return r; }
function relleno(Q) {
  const m = vacia(), y0 = Math.max(0, Math.floor(Math.min(...Q.map(q => q[1])))), y1 = Math.min(G - 1, Math.ceil(Math.max(...Q.map(q => q[1]))));
  for (let y = y0; y <= y1; y++) { const c = y + .5, X = []; for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length]; if (a[1] <= c !== b[1] <= c) X.push(a[0] + (c - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.max(0, Math.round(X[i])); x < Math.min(G, Math.round(X[i + 1])); x++) m[y * G + x] = 1; }
  return m;
}
const disco = (m, x, y, r) => { for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(G - 1, Math.ceil(y + r)); j++) { const w = Math.sqrt(Math.max(0, r * r - (j - y) ** 2)); if (Math.abs(j - y) > r) continue; for (let i = Math.max(0, Math.round(x - w)); i <= Math.min(G - 1, Math.round(x + w)); i++) m[j * G + i] = 1; } };
function linea(Q, w) { const m = vacia(), r = Math.max(.5, w / 2); for (let i = 0; i + 1 < Q.length; i++) { const [a, b] = [Q[i], Q[i + 1]], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / Math.max(1, r / 2))); for (let k = 0; k <= n; k++) disco(m, a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, r); } return m; }

export class Pincel {
  constructor() { this.a = new Uint8Array(G * G * 3); this.o = vacia(); this.dx = this.dy = 0; this.pal = new Map([[TINTA.join(), TINTA]]); }
  t(P) { return P.map(([x, y]) => [(x + this.dx) * S, (y + this.dy) * S]); }
  tinta(m, c) { c = rgb(c); this.pal.set(c.join(), c); for (let i = 0; i < m.length; i++) if (m[i]) { this.a[i * 3] = c[0]; this.a[i * 3 + 1] = c[1]; this.a[i * 3 + 2] = c[2]; } }
  // Sombra abajo a la derecha, luz arriba a la izquierda y línea solo sobre lo ya pintado
  viste(m, filo, c, { sh = 2.4, hi = 1.1, lin = .8, en = null } = {}) {
    const R = rampa(c), sin = q => m.map((v, i) => v && !q[i] ? 1 : 0); if (en) m = m.map((v, i) => v & en[i]); if (lin) this.tinta(filo.map((v, i) => v && !m[i] && this.o[i] && (!en || en[i]) ? 1 : 0), R[0]);
    for (let i = 0; i < m.length; i++) this.o[i] |= m[i]; this.tinta(m, R[3]); if (hi) this.tinta(sin(corre(m, hi * .7, hi)), R[4]); if (sh) { this.tinta(sin(corre(m, -sh * .8, -sh * .7)), R[2]); this.tinta(sin(corre(m, -sh * .34, -sh * .3)), R[1]); } return m;
  }
  forma(P, c, k = {}) { const Q = this.t(k.recta ? P : curva(P, true)), lin = k.lin ?? .8; return this.viste(relleno(Q), lin ? linea([...Q, Q[0]], lin * 2 * S) : null, c, k); }
  ova(x, y, rx, ry, c, k = {}) { return this.forma(Array.from({ length: 28 }, (_, i) => [x + rx * Math.cos(i / 28 * 2 * Math.PI), y + ry * Math.sin(i / 28 * 2 * Math.PI)]), c, { ...k, recta: true }); }
  // Manga, mechón, palo: puntos con su radio
  tubo(P, c, k = {}) {
    const n = 8 + Math.floor(3 * Math.max(...P.slice(1).map((b, i) => Math.hypot(P[i][0] - b[0], P[i][1] - b[1]) / Math.max(.7, Math.min(P[i][2], b[2]))))), m = vacia(), f = vacia(), lin = k.lin ?? .8;
    for (const [x, y, r] of curva(P, false, n)) { const [[a, b]] = this.t([[x, y]]), q = Math.max(.05, r); disco(m, a, b, q * S); disco(f, a, b, (q + lin) * S); } return this.viste(m, f, c, { sh: 1.5, hi: .8, ...k });
  }
  // Trazo plano: pliegue, ribete, hebra. Solo encima de lo pintado
  raya(P, c, w = 1, { en = null, tono = 3, recta = false } = {}) { const m = linea(this.t(recta ? P : curva(P, false)), Math.max(1, Math.round(w * S))), E = en ?? this.o; this.tinta(m.map((v, i) => v & E[i]), rampa(c)[tono]); }
  // Píxeles exactos del dibujo final
  px(x, y, c, w = 1, h = 1, tono = 3, suelto = false) { x = Math.round(x + this.dx) * S; y = Math.round(y + this.dy) * S; const m = vacia(); for (let j = Math.max(0, y); j < Math.min(G, y + h * S); j++) for (let i = Math.max(0, x); i < Math.min(G, x + w * S); i++) { if (suelto) this.o[j * G + i] = 1; if (this.o[j * G + i]) m[j * G + i] = 1; } this.tinta(m, rampa(c)[tono]); }
  // 64x64 en RGBA
  hoja() {
    const pal = [...this.pal.values()], out = new Uint8Array(N * N * 4), n = S * S;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const C = new Map(); let t = 0; const s = [0, 0, 0]; for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const k = (y * S + j) * G + x * S + i; if (!this.o[k]) continue; t++; const v = [this.a[k * 3], this.a[k * 3 + 1], this.a[k * 3 + 2]], q = v.join(); C.set(q, (C.get(q) || 0) + 1); v.forEach((w, z) => { s[z] += w; }); }
      if (t < n * .5) continue; let [q, k] = [...C].sort((a, b) => b[1] - a[1])[0], c = q.split(',').map(Number); if (k < t * .56) { const m = s.map(v => v / t); c = pal.reduce((a, b) => b.reduce((e, v, z) => e + (v - m[z]) ** 2, 0) < a.reduce((e, v, z) => e + (v - m[z]) ** 2, 0) ? b : a); } out.set([...c, 255], (y * N + x) * 4);
    }
    const lleno = (x, y) => x >= 0 && y >= 0 && x < N && y < N && out[(y * N + x) * 4 + 3] > 0, B = []; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!lleno(x, y) && (lleno(x - 1, y) || lleno(x + 1, y) || lleno(x, y - 1) || lleno(x, y + 1))) B.push((y * N + x) * 4); for (const i of B) out.set([...TINTA, 255], i); return out;
  }
}

// ---------- PNG
const TABLA = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }), crc = b => { let c = 0xffffffff; for (const v of b) c = TABLA[(c ^ v) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };
const trozo = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
export function png(w, h, rgba) { const c = Buffer.alloc(13); c.writeUInt32BE(w, 0); c.writeUInt32BE(h, 4); c.set([8, 6, 0, 0, 0], 8); const f = Buffer.alloc((w * 4 + 1) * h); for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(f, y * (w * 4 + 1) + 1); return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), trozo('IHDR', c), trozo('IDAT', deflateSync(f, { level: 9 })), trozo('IEND', Buffer.alloc(0))]); }
// Varios fotogramas de 64x64, uno al lado del otro
export function tira(F) { const w = N * F.length, r = new Uint8Array(w * N * 4); F.forEach((f, i) => { for (let y = 0; y < N; y++) r.set(f.subarray(y * N * 4, (y + 1) * N * 4), (y * w + i * N) * 4); }); return png(w, N, r); }

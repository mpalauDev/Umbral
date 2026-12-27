// Utilidades: matemáticas, azar con semilla y ruido
export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const easeOut = t => 1 - (1 - t) ** 3;
export const easeBack = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
/** Camino más corto de a hasta b por una rejilla de media unidad. libre(x, z) dice si se puede pisar. Si no llega, va al punto alcanzable más cercano */
export function camino(a, b, libre, tope = 5000) {
  const S = .5, q = [[0, 0, -1]], vistos = new Set(['0,0']), D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], ok = (i, j) => libre(a.x + i * S, a.z + j * S); let mejor = 0, md = Math.hypot(b.x - a.x, b.z - a.z);
  for (let k = 0; k < q.length && q.length < tope && md > .3; k++) { const [i, j] = q[k]; for (const [u, v] of D) { const n = (i + u) + ',' + (j + v); if (vistos.has(n) || !ok(i + u, j + v) || (u && v && !(ok(i + u, j) && ok(i, j + v)))) continue; vistos.add(n); q.push([i + u, j + v, k]); const d = Math.hypot(b.x - a.x - (i + u) * S, b.z - a.z - (j + v) * S); if (d < md) { md = d; mejor = q.length - 1; } } }
  const L = []; for (let k = mejor; k > 0; k = q[k][2]) L.unshift({ x: a.x + q[k][0] * S, z: a.z + q[k][1] * S }); return L;
}
export const hex = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255];
export const mixc = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export function rng(seed) {
  let s = seed >>> 0;
  const f = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.r = (a, b) => a + (b - a) * f();
  f.i = n => Math.floor(f() * n);
  f.pick = a => a[Math.floor(f() * a.length)];
  f.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = f.i(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  return f;
}
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export function noise(x, y, z = 0) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z);
  let u = x - X, v = y - Y, w = z - Z; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); w = w * w * (3 - 2 * w);
  return lerp(lerp(lerp(h3(X, Y, Z), h3(X + 1, Y, Z), u), lerp(h3(X, Y + 1, Z), h3(X + 1, Y + 1, Z), u), v),
    lerp(lerp(h3(X, Y, Z + 1), h3(X + 1, Y, Z + 1), u), lerp(h3(X, Y + 1, Z + 1), h3(X + 1, Y + 1, Z + 1), u), v), w);
}

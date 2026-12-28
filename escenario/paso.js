// ¿Se puede seguir andando por la sala? Una cuadrícula del suelo que se inunda desde una puerta: lo que se coloque no puede dejar fuera a ninguna otra ni cerrar un rincón.
// Sin gráficos: lo usa adornos.js y se prueba en pruebas/decorado.test.js
const H = .4, CUERPO = .38, DENTRO = 2.6, PERDIDA = 8, NORMAL = { 'x-': [-1, 0], 'x+': [1, 0], 'z-': [0, -1], 'z+': [0, 1] };

// lim: { x0, z0, x1, z1 }. suelo(x, z) < 0 es suelo. puertas: [{ x, z, lado }]. choques: [{ x, z, r }], lo que ya estorba
export function creaPaso({ lim, suelo, puertas, choques = [] }) {
  const nx = Math.ceil((lim.x1 - lim.x0) / H) + 1, nz = Math.ceil((lim.z1 - lim.z0) / H) + 1, X = i => lim.x0 + i * H, Z = j => lim.z0 + j * H; let libre = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) libre[j * nx + i] = suelo(X(i), Z(j)) < -.3 ? 1 : 0;
  const tapa = (L, C) => { let n = 0; for (const c of C) { const r = c.r + CUERPO, a = Math.max(0, Math.floor((c.x - r - lim.x0) / H)), b = Math.min(nx - 1, Math.ceil((c.x + r - lim.x0) / H)); for (let j = Math.max(0, Math.floor((c.z - r - lim.z0) / H)); j <= Math.min(nz - 1, Math.ceil((c.z + r - lim.z0) / H)); j++) for (let i = a; i <= b; i++) if (L[j * nx + i] && Math.hypot(X(i) - c.x, Z(j) - c.z) < r) { L[j * nx + i] = 0; n++; } } return n; };
  // casilla libre más cercana a donde se aparece al cruzar cada puerta
  const metas = puertas.map(p => { const [a, b] = NORMAL[p.lado]; return [p.x - a * DENTRO, p.z - b * DENTRO]; });
  const cerca = (L, [x, z]) => { let m = .9, k = -1; for (let j = Math.max(0, Math.floor((z - 1 - lim.z0) / H)); j <= Math.min(nz - 1, Math.ceil((z + 1 - lim.z0) / H)); j++) for (let i = Math.max(0, Math.floor((x - 1 - lim.x0) / H)); i <= Math.min(nx - 1, Math.ceil((x + 1 - lim.x0) / H)); i++) { const d = Math.hypot(X(i) - x, Z(j) - z); if (L[j * nx + i] && d < m) { m = d; k = j * nx + i; } } return k; };
  const inunda = L => { const C = metas.map(m => cerca(L, m)), V = new Uint8Array(L.length), pila = [C[0]]; let n = 0; if (!(C[0] >= 0)) return { n: 0, llega: C.map(() => false) }; V[C[0]] = 1; while (pila.length) { const k = pila.pop(), i = k % nx; n++; for (const q of [i ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) if (q >= 0 && q < L.length && L[q] && !V[q]) { V[q] = 1; pila.push(q); } } return { n, llega: C.map(k => k >= 0 && !!V[k]) }; };
  tapa(libre, choques); let ahora = inunda(libre);
  // cabe(C): si se puede poner esto sin cortar nada ni pisar donde se aparece al entrar. Si cabe, se queda apuntado
  return { cabe(C) { if (C.some(c => metas.some(([x, z]) => Math.hypot(c.x - x, c.z - z) < c.r + .7))) return false; const L = libre.slice(), quita = tapa(L, C), d = inunda(L); if (d.llega.some((v, i) => !v && ahora.llega[i]) || d.n < ahora.n - quita - PERDIDA) return false; libre = L; ahora = d; return true; }, get llega() { return ahora.llega; } };
}

// Reglas del terreno de una zona: qué hay en cada loseta, a qué altura, y qué se alcanza con unas habilidades. Sin gráficos ni DOM.
// Coordenadas: las de la sala, con (0, 0) en la loseta (ci, cj) y losetas de 2x2.
export const PISO = 1.5;                                  // alto de cada altura
export const VACIO = '_P:%', AGUA = '~bC';                // losetas sin suelo de roca debajo (las plataformas y las losas flojas llevan su propia pieza)
export const MACIZO = 'XGOoafjrs1234V$RBQ';   // no se puede estar encima
const VECINOS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

export class Terreno {
  constructor({ mapa, alturas = [], miradas = {}, ci, cj }) { Object.assign(this, { mapa, alturas, miradas, ci, cj, w: mapa[0].length, h: mapa.length }); }
  t(i, j) { return this.mapa[j]?.[i] ?? '.'; }
  n(i, j) { return +(this.alturas[j]?.[i] ?? 0) || 0; }
  loseta(x, z) { return [Math.round(x / 2) + this.ci, Math.round(z / 2) + this.cj]; }
  centro(i, j) { return [(i - this.ci) * 2, (j - this.cj) * 2]; }
  de(x, z) { return this.t(...this.loseta(x, z)); }
  suelo(i, j) { const t = this.t(i, j); return t !== '.' && !VACIO.includes(t) && !AGUA.includes(t); }
  // Losetas con una letra: [[i, j]]
  busca(letras) { const L = []; this.mapa.forEach((f, j) => [...f].forEach((c, i) => { if (letras.includes(c)) L.push([i, j]); })); return L; }
  // Hacia dónde sube una rampa, una escalera, una pared o una cascada: la loseta vecina más alta
  sube(i, j) { return VECINOS.find(([a, b]) => this.t(i + a, j + b) !== '.' && this.n(i + a, j + b) === this.n(i, j) + 1) ?? null; }
  // Altura del suelo en un punto; en la rampa, la que toca
  alto(x, z) {
    const [i, j] = this.loseta(x, z), h = this.n(i, j) * PISO; if (this.t(i, j) !== '/') return h; const d = this.sube(i, j); if (!d) return h;
    const [cx, cz] = this.centro(i, j); return h + PISO * Math.max(0, Math.min(1, ((x - cx) * d[0] + (z - cz) * d[1] + 1) / 2));
  }
  // Recorrido en línea recta de una plataforma o un guardia: las losetas de los dos extremos
  tramo(i, j, letra) { for (const eje of [[1, 0], [0, 1]]) { const va = s => { let k = 0; while (this.t(i + eje[0] * s * (k + 1), j + eje[1] * s * (k + 1)) === letra) k++; return k; }, a = va(-1), b = va(1); if (a + b) return [[i - eje[0] * a, j - eje[1] * a], [i + eje[0] * b, j + eje[1] * b]]; } return [[i, j], [i, j]]; }
  // A qué losetas se llega desde [i, j]. sabe: { surf, trepa, gancho, cascada, buceo, rocas, zarzas }. Los bloques y las antorchas cuentan como un muro
  // vedada(i, j): losetas prohibidas, porque alguien las mira (miradas.js)
  alcanza(desde, sabe = {}, vedada = () => false) {
    const K = (i, j) => `${i},${j}`, ve = new Set(), cola = [], pisa = (i, j) => { const t = this.t(i, j); return this.suelo(i, j) ? !MACIZO.includes(t) || t === 'R' && !!sabe.rocas || t === 'B' && !!sabe.zarzas : t === '%' || t === 'P' || t === ':' || AGUA.includes(t) && !!sabe.surf; };
    const pon = (i, j) => { if (pisa(i, j) && !vedada(i, j) && !ve.has(K(i, j))) { ve.add(K(i, j)); cola.push([i, j]); } }; pon(...desde);
    while (cola.length) {
      const [i, j] = cola.shift(), t = this.t(i, j), n = this.n(i, j), d = '/HTC'.includes(t) ? this.sube(i, j) : null;
      for (const [a, b] of VECINOS) {
        const u = this.t(i + a, j + b), m = this.n(i + a, j + b), agua = AGUA.includes(t) || AGUA.includes(u); if (m < n && !VACIO.includes(u) || m === n) pon(i + a, j + b);
        if (d && d[0] === a && d[1] === b && (t === '/' || t === 'H' || t === 'T' && sabe.trepa || t === 'C' && sabe.cascada)) pon(i + a, j + b);
        // un salto cruza un foso de una loseta
        if (!agua && this.suelo(i, j) && VACIO.includes(u) && !vedada(i + a, j + b) && this.suelo(i + 2 * a, j + 2 * b) && this.n(i + 2 * a, j + 2 * b) <= n) pon(i + 2 * a, j + 2 * b);
      }
      if (t === 'Z') for (const q of this.busca('z')) pon(...q);
      if (t === 'b' && sabe.buceo) for (const q of this.busca('b')) pon(...q);
      if (sabe.gancho && this.suelo(i, j)) for (const [a, b] of this.busca('G')) if (Math.hypot(a - i, b - j) <= GANCHO / 2 && Math.abs(this.n(a, b) - n) <= 1) { const q = this.junto(a, b, i, j, false); if (q) pon(...q); }
    }
    return ve;
  }
  // La loseta libre pegada a [a, b] que cae más cerca (o más lejos) de [i, j]
  junto(a, b, i, j, cerca = true) { const L = VECINOS.map(([x, y]) => [a + x, b + y]).filter(q => this.suelo(...q) && !MACIZO.includes(this.t(...q)) && this.n(...q) === this.n(a, b)); return L.sort((p, q) => (Math.hypot(p[0] - i, p[1] - j) - Math.hypot(q[0] - i, q[1] - j)) * (cerca ? 1 : -1))[0] ?? null; }
}
export const GANCHO = 14;                                 // alcance del gancho, en unidades

// ¿Se puede dejar cada losa con un bloque encima empujando de uno en uno? Devuelve cuántos empujones hacen falta, o -1. desde: donde está el personaje
export function resuelveLosas(T, desde, tope = 200000) {
  const losas = T.busca('*').map(q => q.join()), ini = T.busca('Q').map(q => q.join()).sort(), libre = (i, j) => T.suelo(i, j) && (!MACIZO.includes(T.t(i, j)) || T.t(i, j) === 'Q') && !'/'.includes(T.t(i, j)), nivel = T.n(...T.busca('Q')[0]);
  const zona = (B, p) => { const v = new Set([p.join()]), c = [p]; while (c.length) { const [i, j] = c.pop(); for (const [a, b] of VECINOS) { const k = [i + a, j + b], s = k.join(); if (!v.has(s) && !B.includes(s) && libre(...k) && T.n(...k) === nivel) { v.add(s); c.push(k); } } } return v; };
  const cola = [[ini, desde, 0]], ya = new Set();
  while (cola.length && ya.size < tope) {
    const [B, p, n] = cola.shift(); if (losas.every(l => B.includes(l))) return n; const Zn = zona(B, p), k = B.join('|') + '@' + [...Zn].sort()[0]; if (ya.has(k)) continue; ya.add(k);
    for (const s of B) { const [i, j] = s.split(',').map(Number); for (const [a, b] of VECINOS) { const d = [i + a, j + b]; if (Zn.has(`${i - a},${j - b}`) && libre(...d) && T.n(...d) === nivel && !B.includes(d.join())) cola.push([B.map(q => q === s ? d.join() : q).sort(), [i, j], n + 1]); } }
  }
  return -1;
}

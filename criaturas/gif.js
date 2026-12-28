// Lee un GIF animado y lo deja como tira de fotogramas en un lienzo, que es lo que dibuja render/gfx.js.
// Admite cualquier tamaño y número de fotogramas; los repetidos se guardan una sola vez.
const LADO = 1024, PIXELES = 64e6;
export function leerGif(buf) {
  const b = new Uint8Array(buf); let p = 6; const u16 = () => { const v = b[p] | b[p + 1] << 8; p += 2; return v; };
  if (String.fromCharCode(b[0], b[1], b[2]) !== 'GIF') throw new Error('No es un GIF');
  const w = u16(), h = u16(), fl = b[p]; p += 3; const paleta = n => { const q = b.subarray(p, p + n * 3); p += n * 3; return q; }, global = fl & 128 ? paleta(2 << (fl & 7)) : null, salta = () => { while (b[p]) p += b[p] + 1; p++; };
  if (!w || !h || w > LADO || h > LADO) throw new Error(`El GIF mide ${w}×${h} y el máximo es ${LADO}×${LADO}`); let lienzo = new Uint8ClampedArray(w * h * 4), trans = -1, ms = 100, quita = 0; const cuadros = [], orden = [], claves = new Map();
  while (p < b.length) {
    const t = b[p++]; if (t === 0x3b) break;
    if (t === 0x21) { const e = b[p++]; if (e === 0xf9) { p++; const f = b[p++]; quita = f >> 2 & 7; ms = u16() * 10 || 100; trans = f & 1 ? b[p] : -1; p += 2; } else salta(); continue; }
    if (t !== 0x2c) continue;
    const x = u16(), y = u16(), W = u16(), H = u16(), f = b[p++], pal = f & 128 ? paleta(2 << (f & 7)) : global, min = b[p++], d = []; while (b[p]) { d.push(b.subarray(p + 1, p + 1 + b[p])); p += b[p] + 1; } p++;
    const ix = lzw(d, min, W * H), antes = quita === 3 ? lienzo.slice() : null; let k = 0;
    const fila = j => { for (let i = 0; i < W; i++) { const c = ix[k++]; if (c === trans || c === undefined) continue; const o = ((y + j) * w + x + i) * 4; lienzo[o] = pal[c * 3]; lienzo[o + 1] = pal[c * 3 + 1]; lienzo[o + 2] = pal[c * 3 + 2]; lienzo[o + 3] = 255; } };
    if (f & 64) for (const [a, s] of [[0, 8], [4, 8], [2, 4], [1, 2]]) for (let j = a; j < H; j += s) fila(j); else for (let j = 0; j < H; j++) fila(j);
    const clave = lienzo.join(); let n = claves.get(clave); if (n === undefined) { n = cuadros.length; claves.set(clave, n); if (cuadros.length * w * h > PIXELES) throw new Error('El GIF tiene demasiados fotogramas para su tamaño'); cuadros.push(lienzo.slice()); } orden.push([n, ms]);
    if (quita === 3) lienzo = antes; else if (quita === 2) for (let j = y; j < y + H; j++) lienzo.fill(0, (j * w + x) * 4, (j * w + x + W) * 4); trans = -1; quita = 0; ms = 100;
  }
  if (!cuadros.length || !cuadros.some(q => q.some((v, i) => i % 4 === 3 && v))) throw new Error('El GIF está vacío o cortado');
  return { w, h, cuadros, orden, total: orden.reduce((s, o) => s + o[1], 0) };
}
function lzw(partes, min, n) {
  const d = new Uint8Array(partes.reduce((s, q) => s + q.length, 0)); let o = 0; for (const q of partes) { d.set(q, o); o += q.length; }
  const out = new Uint8Array(n), pre = new Int16Array(4096), suf = new Uint8Array(4096), pila = new Uint8Array(4097), fin = (1 << min) + 1, limpia = 1 << min; for (let i = 0; i < limpia; i++) suf[i] = i;
  let bits = 0, nb = 0, p = 0, tam = min + 1, sig = fin + 1, ant = -1, pri = 0, k = 0;
  while (k < n) {
    while (nb < tam) { if (p >= d.length) return out; bits |= d[p++] << nb; nb += 8; } let c = bits & (1 << tam) - 1; bits >>>= tam; nb -= tam;
    if (c === limpia) { tam = min + 1; sig = fin + 1; ant = -1; continue; } if (c === fin) break; if (ant < 0) { out[k++] = pri = suf[c]; ant = c; continue; }
    const este = c; let s = 0; if (c >= sig) { pila[s++] = pri; c = ant; } while (c > fin) { pila[s++] = suf[c]; c = pre[c]; } pri = suf[c]; pila[s++] = pri; while (s && k < n) out[k++] = pila[--s];
    if (sig < 4096) { pre[sig] = ant; suf[sig++] = pri; if (sig === 1 << tam && tam < 12) tam++; } ant = este;
  }
  return out;
}
// Medidas del cuerpo, sacadas del propio dibujo: nadie tiene que escribirlas en la ficha
export function mideGif(g) {
  let x0 = g.w, x1 = 0, y0 = g.h, y1 = 0; for (const q of g.cuadros) for (let i = 3; i < q.length; i += 4) if (q[i]) { const n = i >> 2, x = n % g.w, y = n / g.w | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x + 1); y0 = Math.min(y0, y); y1 = Math.max(y1, y + 1); }
  // Si los pies suben y bajan solos en la animación, ya trae su propio vuelo
  const suelo = g.cuadros.map(q => { for (let i = q.length - 1; i > 0; i -= 4) if (q[i]) return (i >> 2) / g.w | 0; return y1; }), quieto = Math.max(...suelo) - Math.min(...suelo) < 3;
  return { quieto, celdaX: g.w, celda: g.h, pies: y1, alto: y1 - y0, ancho: x1 - x0, cara: [Math.round((x0 + x1) / 2), Math.round(y0 + (y1 - y0) * .38)] };
}
export function tira(g) { const n = g.cuadros.length, c = document.createElement('canvas'); c.width = g.w * n; c.height = g.h; const x = c.getContext('2d'); g.cuadros.forEach((q, i) => x.putImageData(new ImageData(q, g.w, g.h), i * g.w, 0)); return c; }

// Lee un .zip sin librerías. Solo saca archivos en memoria: nunca escribe en el disco.
// Rechaza rutas que salgan de su carpeta, enlaces, archivos cifrados y bombas (lo que se descomprime se cuenta mientras sale, no se cree lo que dice el .zip).
export const TOPES = { archivos: 6000, total: 400e6, json: 25e6, gif: 8e6, zip: 300e6 };
const falla = t => { throw new Error(t); };
// '' si la ruta vale; si no, por qué no
export function malaRuta(r) {
  if (!r || r.length > 240) return 'vacía o demasiado larga'; if (/[\\\0-\x1f:]/.test(r)) return 'lleva caracteres que no valen';
  if (r.startsWith('/')) return 'es absoluta'; return r.split('/').some(q => q === '..' || q === '.') ? 'sale de la carpeta del mod' : '';
}
// Basura que añaden los sistemas al comprimir
export const sobra = r => /(^|\/)(__MACOSX|\.DS_Store|Thumbs\.db|desktop\.ini|\.git|\._[^/]*)(\/|$)/i.test(r);
export async function abreZip(buf, T = TOPES) {
  const b = new Uint8Array(buf), v = new DataView(b.buffer, b.byteOffset, b.byteLength); if (b.length > T.zip) falla(`El .zip pesa más de ${Math.round(T.zip / 1e6)} MB`);
  let f = b.length - 22; const tope = Math.max(0, b.length - 22 - 65535); while (f >= tope && v.getUint32(f, true) !== 0x06054b50) f--; if (f < tope || f < 0) falla('No es un .zip o está cortado');
  const n = v.getUint16(f + 10, true); let p = v.getUint32(f + 16, true); if (n === 0xffff || p === 0xffffffff) falla('Es un .zip de 64 bits, que no se admite'); if (n > T.archivos) falla(`Trae ${n} archivos y el máximo es ${T.archivos}`);
  const E = new Map(), txt = new TextDecoder(); let total = 0;
  for (let i = 0; i < n; i++) {
    if (p + 46 > b.length || v.getUint32(p, true) !== 0x02014b50) falla('El índice del .zip está roto');
    const hecho = v.getUint16(p + 4, true) >> 8, marcas = v.getUint16(p + 8, true), metodo = v.getUint16(p + 10, true), crc = v.getUint32(p + 16, true), comp = v.getUint32(p + 20, true), real = v.getUint32(p + 24, true), ln = v.getUint16(p + 28, true), le = v.getUint16(p + 30, true), lc = v.getUint16(p + 32, true), modo = v.getUint32(p + 38, true) >>> 16, en = v.getUint32(p + 42, true);
    const ruta = txt.decode(b.subarray(p + 46, p + 46 + ln)); p += 46 + ln + le + lc; const mal = malaRuta(ruta.replace(/\/$/, '')); if (mal) falla(`La ruta "${ruta.slice(0, 80).replace(/[\0-\x1f]/g, '?')}" ${mal}`);
    if (hecho === 3 && (modo & 0xf000) === 0xa000) falla(`"${ruta}" es un enlace`); if (ruta.endsWith('/') || sobra(ruta)) continue; if (marcas & 1) falla('Está protegido con contraseña'); if (metodo !== 0 && metodo !== 8) falla(`"${ruta}" usa una compresión que no se admite`);
    const max = /\.json$/i.test(ruta) ? T.json : T.gif; if (real > max) falla(`"${ruta}" pesa más de ${Math.round(max / 1e6)} MB`); if ((total += real) > T.total) falla(`Descomprimido pesa más de ${Math.round(T.total / 1e6)} MB`); if (E.has(ruta)) falla(`"${ruta}" está dos veces`);
    E.set(ruta, { metodo, comp, real, en, crc });
  }
  let sacado = 0;
  const lee = async ruta => {
    const e = E.get(ruta); if (!e) return null; if (e.en + 30 > b.length || v.getUint32(e.en, true) !== 0x04034b50) falla(`"${ruta}" está roto dentro del .zip`);
    const d = e.en + 30 + v.getUint16(e.en + 26, true) + v.getUint16(e.en + 28, true), q = b.subarray(d, d + e.comp); if (q.length !== e.comp) falla(`"${ruta}" está cortado`); let s;
    if (!e.metodo) s = q.slice(); else {
      s = new Uint8Array(e.real); let k = 0; const r = new Blob([q]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      try { for (;;) { const { done, value } = await r.read(); if (done) break; if (k + value.length > e.real) { r.cancel().catch(() => { }); falla(`"${ruta}" es más grande de lo que dice el .zip`); } s.set(value, k); k += value.length; } } catch (x) { if (/más grande/.test(x.message)) throw x; falla(`"${ruta}" está roto dentro del .zip`); } if (k !== e.real) falla(`"${ruta}" está cortado`);
    }
    if (s.length !== e.real || crc32(s) !== e.crc) falla(`"${ruta}" está roto dentro del .zip`); if ((sacado += s.length) > T.total * 2) falla('Se ha descomprimido demasiado'); return s;
  };
  return { rutas: [...E.keys()], pesa: r => E.get(r)?.real ?? 0, lee };
}
let tablaCRC; const crc32 = d => { tablaCRC ||= Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; }); let c = 0xffffffff; for (let i = 0; i < d.length; i++) c = tablaCRC[(c ^ d[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; };

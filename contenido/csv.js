// CSV de una tabla del modelo: primera línea, las columnas. Las columnas json van como JSON dentro de su celda; una celda vacía es "sin valor".
import { TABLAS } from './esquema.js';
export function leerCSV(texto) {
  const F = []; let f = [], c = '', q = false; const t = texto.replace(/^\ufeff/, ''), sep = (t.split(/\r?\n/, 1)[0].match(/;/g)?.length ?? 0) > (t.split(/\r?\n/, 1)[0].match(/,/g)?.length ?? 0) ? ';' : ','; // Excel en español separa con punto y coma
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { c += '"'; i++; } else q = false; } else c += x; } else if (x === '"') q = true; else if (x === sep) { f.push(c); c = ''; } else if (x === '\n' || x === '\r') { if (x === '\r' && t[i + 1] === '\n') i++; f.push(c); F.push(f); f = []; c = ''; } else c += x; }
  if (q) throw new Error('Hay unas comillas sin cerrar'); if (c || f.length) { f.push(c); F.push(f); } return F.filter(l => l.some(v => v.trim() !== ''));
}
const VALOR = { num: (v, coma) => { const n = Number(coma ? v.replace(',', '.') : v); return Number.isNaN(n) ? v : n; }, bool: v => /^(true|1|sí|si)$/i.test(v) ? true : /^(false|0|no)$/i.test(v) ? false : v, json: v => { try { return JSON.parse(v); } catch { throw new Error(`JSON mal escrito: ${v.slice(0, 40)}`); } } }; VALOR.ent = VALOR.num;
// Filas de una tabla. Lo que no encaja se deja como texto y lo señala el validador
export function deCSV(tabla, texto) {
  const col = TABLAS[tabla]?.col; if (!col) throw new Error(`No existe la tabla "${tabla}"`); const [cab, ...F] = leerCSV(texto); if (!cab) return []; const K = cab.map(k => k.trim()); if (!K.includes('id')) throw new Error(`A "${tabla}" le falta la columna "id"`);
  return F.map((f, i) => { const r = {}; K.forEach((k, j) => { const v = (f[j] ?? '').trim(); if (v === '') return; try { r[k] = VALOR[col[k]?.t]?.(v, true) ?? v; } catch (e) { throw new Error(`${tabla}, línea ${i + 2}, "${k}": ${e.message}`); } }); return r; });
}
export function aCSV(tabla, filas) { const K = Object.keys(TABLAS[tabla].col), c = v => { const s = v === undefined || v === null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v); return /[",;\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }; return [K.join(','), ...filas.map(f => K.map(k => c(TABLAS[tabla].col[k].t === 'json' && typeof f[k] === 'string' ? JSON.stringify(f[k]) : f[k])).join(','))].join('\n') + '\n'; }

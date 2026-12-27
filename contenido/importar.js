// Junta los archivos que alguien elige (JSON o CSV) en un paquete sin guardar. No valida el contenido: eso lo hace revisa() del cargador.
// Vale un único JSON con todo (el que descarga catalogos.html), los siete .json de una carpeta o un CSV por tabla con su manifest.json.
import { TABLAS, ARCHIVOS, VERSION_ESQUEMA, tablasDe } from './esquema.js';
import { arma } from './cargador.js';
import { deCSV, aCSV } from './csv.js';
const SUELTOS = ['manifest', 'game', ...ARCHIVOS], mal = (texto, tabla = 'paquete') => ({ nivel: 'error', tabla, id: null, texto });
export function importa(archivos) {
  const A = {}, avisos = [], visto = new Set(), pon = (k, v) => { if (visto.has(k)) avisos.push(mal(`"${k}" viene en más de un archivo`, k)); else { visto.add(k); return v(); } };
  for (const { nombre, texto } of archivos) {
    const n = nombre.split(/[\\/]/).pop(), base = n.replace(/\.(json|csv)$/i, '');
    try {
      if (/\.csv$/i.test(n)) {
        if (!TABLAS[base]) { avisos.push(mal(`${n}: no hay ninguna tabla "${base}". Las tablas son ${Object.keys(TABLAS).join(', ')}`)); continue; }
        pon(base, () => { (A[TABLAS[base].archivo] ??= {})[base] = deCSV(base, texto); });
      } else if (/\.json$/i.test(n)) {
        let o; try { o = JSON.parse(texto.replace(/^\ufeff/, '')); } catch { throw new Error('no es un JSON válido'); } if (!o || typeof o !== 'object' || Array.isArray(o)) throw new Error('tiene que ser un objeto');
        const partes = SUELTOS.includes(base) ? { [base]: o } : o.manifest ? Object.fromEntries(SUELTOS.filter(k => o[k]).map(k => [k, o[k]])) : null; if (!partes) throw new Error(`no es un archivo de paquete. Se admiten ${SUELTOS.join(', ')} o un único JSON con todo`);
        for (const [k, v] of Object.entries(partes)) if (k === 'manifest' || k === 'game') pon(k, () => { A[k] = v; }); else for (const [t, F] of Object.entries(v)) if (tablasDe(k).includes(t)) pon(t, () => { (A[k] ??= {})[t] = F; }); else (A[k] ??= {})[t] = F;
      } else avisos.push(mal(`${n}: solo se admiten .json y .csv`));
    } catch (e) { avisos.push(mal(`${n}: ${e.message}`)); }
  }
  // Con CSV es normal no traer las tablas que no se usan: cuentan como vacías
  for (const a of ARCHIVOS) { A[a] ??= {}; for (const t of tablasDe(a)) A[a][t] ??= []; }
  return arma(A, avisos);
}
export const aUnJSON = ({ manifest, juego, tablas }) => JSON.stringify({ manifest, ...(juego ? { game: juego } : {}), ...Object.fromEntries(ARCHIVOS.map(a => [a, { schema_version: VERSION_ESQUEMA, ...Object.fromEntries(tablasDe(a).map(t => [t, tablas[t]])) }])) }, null, 1) + '\n';
// [[nombre, texto]] de todas las tablas con filas, más el manifest y game.json
export const aCSVs = ({ manifest, juego, tablas }) => [['manifest.json', JSON.stringify(manifest, null, 2) + '\n'], ...(juego ? [['game.json', JSON.stringify(juego, null, 2) + '\n']] : []), ...Object.keys(TABLAS).filter(t => tablas[t].length).map(t => [t + '.csv', '\ufeff' + aCSV(t, tablas[t])])];

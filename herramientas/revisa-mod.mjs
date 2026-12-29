// Revisa un mod sin abrir el juego y dice lo mismo que diría él. Uso: node herramientas/revisa-mod.mjs mods/mi_mod  (o mods/mi_mod.zip)
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { leeMod, aplicaMods } from '../contenido/mods.js';
import { abreZip } from '../contenido/zip.js';
import { SISTEMAS, DE_CODIGO, aplicaSistemas } from '../contenido/sistemas.js';
import { leeCarpeta } from '../contenido/cargador.js';
const de = process.argv[2]; if (!de || !existsSync(de)) { console.error('Uso: node herramientas/revisa-mod.mjs mods/mi_mod'); process.exit(2); }
const R = new URL('../', import.meta.url), J = f => JSON.parse(readFileSync(new URL(f, R), 'utf8')), L = new Map(); let f;
if (statSync(de).isDirectory()) { const mira = d => { for (const n of readdirSync(join(de, d))) { const r = d ? `${d}/${n}` : n; if (statSync(join(de, r)).isDirectory()) mira(r); else L.set(r, statSync(join(de, r)).size); } }; mira(''); f = { rutas: [...L.keys()], pesa: r => L.get(r), lee: async r => readFileSync(join(de, r)) }; }
else try { f = await abreZip(readFileSync(de)); } catch (e) { console.log('NO VALE\n  ' + e.message); process.exit(1); }
const m = await leeMod({ nombre: de, ...f, url: r => r }), base = await leeCarpeta('umbral', async r => existsSync(new URL(r, R)) ? J(r) : null), r = aplicaMods(base, [m], { ...J('combate/ajustes.json'), progreso: J('criaturas/progreso.json') }), q = r.mods[0]; aplicaSistemas({ ...Object.fromEntries(Object.entries(SISTEMAS).map(([k, f]) => [k, J(f + '.json')])), ...DE_CODIGO }, r.sistemas);
console.log(`${q.vale ? 'VALE' : 'NO VALE'}: ${q.nombre} ${q.version}, ${Object.keys(m.sprites).length} dibujos`); for (const t of q.errores) console.log('  Error: ' + t); for (const t of q.avisos) console.log('  Aviso: ' + t); process.exit(q.vale ? 0 : 1);

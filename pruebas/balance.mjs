// Ensaya la captura adaptativa: 500 grupos por pareja y nivel. Son sorteos, no partidas. Uso: node pruebas/balance.mjs [mods/mi_mod]
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { abre, montar, ajustes, resto, J } from './util.js';
import { partida } from './partida-util.js';
import { leeMod, aplicaMods } from '../contenido/mods.js';
import { encuentro, amenaza, fase } from '../roguelike/equilibrio.js';
let p = await abre('umbral'); const de = process.argv[2];
if (de) {
  const L = readdirSync(de, { recursive: true }).map(r => r.replaceAll('\\', '/')).filter(r => statSync(join(de, r)).isFile()), m = await leeMod({ nombre: de, rutas: L, pesa: r => statSync(join(de, r)).size, url: r => r, lee: async r => readFileSync(join(de, r)) }), q = aplicaMods(p, [m], { ...ajustes, progreso: J('criaturas/progreso.json') });
  if (!q.mods[0].vale) { console.error(q.mods[0].errores.join('\n')); process.exit(1); } p = q.p;
}
const D = montar(p, undefined, { ...resto(), plantas: J('roguelike/plantas.json').lista }), I = D.reparto.iniciales;
for (const [a, b, nivel, planta] of [[0, 1, 1, 0], [1, 2, 1, 0], [2, 0, 1, 0], [0, 1, 2, 0], [0, 1, 6, 0], [0, 1, 13, 1], [0, 1, 30, 4], [0, 1, 55, 8]]) {
  const x = partida(D, { pareja: [I[a], I[b]], planta, nivel }), pareja = [I[a], I[b]].map(id => x.prog.forma(id, nivel)), g = partida(D, { pareja, planta, nivel }), ids = new Set(), prof = nivel === 1 ? 1 : 3; let max = 0, pasan = 0, total = 0;
  for (let k = 0; k < 500; k++) for (const c of encuentro(g, { prof, criaturas: [1, 2] })) { const v = amenaza(g, c, g.team); ids.add(c.id); total++; max = Math.max(max, v); if (v > fase(g.run, prof, planta).limite) pasan++; }
  console.log(`${pareja.map(i => D.criaturas[i].nombre).join(' y ')}, nivel ${nivel}, planta ${planta + 1}: ${ids.size} especies en 500 sorteos; mayor golpe estimado, ${(max * 100).toFixed(2)} %; por encima del límite, ${pasan} de ${total}`);
}

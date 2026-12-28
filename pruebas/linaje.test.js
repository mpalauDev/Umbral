// Linaje: lo que comparte una familia, los desafíos, los dones y el tope de los IV
import test from 'node:test';
import assert from 'node:assert/strict';
import { Progreso } from '../criaturas/progreso.js';
import { crearMotor } from '../motor/motor.js';
import { Linaje, cuentaGolpes, deLinaje } from '../roguelike/linaje.js';
import { Crecer } from '../roguelike/crecer.js';
import { abre, montar, J } from './util.js';
const K = J('criaturas/linaje.json'), U = await abre('umbral');
// Aquí se juntan tres criaturas en una familia, cada una con un movimiento propio que comprar
function familia() {
  const D = { ...montar(U), progreso: J('criaturas/progreso.json'), linaje: K }, [a, b, c] = Object.keys(D.criaturas), sola = Object.keys(D.criaturas).find(i => D.criaturas[i].raiz === i && !D.criaturas[i].evoluciones.length && D.criaturas[i].rareza !== 'jefe'), libres = Object.keys(D.ataques).filter(m => m !== D.basico && ![a, b, c].some(i => D.criaturas[i].aprende.some(q => q.ataque === m)));
  [a, b, c].forEach((id, i, L) => { D.criaturas[id] = { ...D.criaturas[id], raiz: a, previa: L[i - 1], evoluciones: L[i + 1] ? [{ a: L[i + 1], condiciones: [{ kind: 'level', value: 5 * (i + 1) }] }] : [], desbloquea: { ataques: [{ ataque: libres[i], nivel: 4, caramelos: 3 }], habilidades: [] } }; });
  return { D, a, b, c, sola, m: libres };
}
test('linaje: lo que se mejora en la primera forma vale en todas, y al revés', () => {
  const { D, a, b, c } = familia(), G = new Progreso(D, {}); G.sumar(a, 10); assert.equal(G.caramelos(c), 10); assert.ok(G.desbloquear(c, 'iv_vida')); assert.equal(G.genes(a).ivs.vida, 1); assert.deepEqual(G.familia(b), [a, b, c]);
  G.avanza(b, 'combates', 25); assert.deepEqual(G.dones(a), { vida: 10 }); assert.deepEqual(G.dones(c), { vida: 10 });
});
test('linaje: los movimientos de una evolución se abren al alcanzarla, y solo los usa ella y las siguientes', () => {
  const { D, a, b, c, m } = familia(), meta = { seen: [a] }, G = new Progreso(D, meta); G.sumar(a, 20); assert.match(G.falta(b, 'at_' + m[1]), /^Llega antes a /); assert.ok(!G.desbloquear(b, 'at_' + m[1])); meta.seen.push(b); assert.ok(G.desbloquear(b, 'at_' + m[1])); assert.ok(G.desbloquear(a, 'at_' + m[0]));
  const sabe = id => G.aprende(id, true).map(q => q.ataque); assert.ok(sabe(a).includes(m[0]) && !sabe(a).includes(m[1])); assert.ok(sabe(c).includes(m[0]) && sabe(c).includes(m[1]) && !sabe(c).includes(m[2]));
  assert.deepEqual(G.estrena(a, b, 5).ataques, [m[1]]); assert.deepEqual(G.estrena(a, b, 3).ataques, []); assert.deepEqual(G.estrena(b, c, 9).ataques, []);
});
test('linaje: cada desafío se cobra una vez, y los rangos abren IV y huecos', () => {
  const { D, a } = familia(), G = new Progreso(D, {}), S = G.suyos(a); assert.ok(S.some(d => d.si === 'evoluciona') && !S.some(d => d.si === 'unica')); assert.equal(S.length, K.rangos.at(-1).de);
  G.sumar(a, 1000); for (let i = 0; i < 10; i++) assert.ok(G.desbloquear(a, 'iv_vida')); assert.match(G.falta(a, 'iv_vida'), /desafíos más/); assert.ok(!G.desbloquear(a, 'iv_vida'));
  const antes = G.caramelos(a); assert.equal(G.avanza(a, 'combates', 24).nuevos.length, 0); assert.equal(G.avanza(a, 'combates').nuevos.length, 1); assert.equal(G.avanza(a, 'combates', 99).nuevos.length, 0); assert.equal(G.caramelos(a), antes + S[0].caramelos);
  G.avanza(a, 'remates', 40); assert.equal(G.topeIv(a), 15); assert.ok(G.desbloquear(a, 'iv_vida')); assert.deepEqual(G.datos(a).dones, [S[0].id]); assert.ok(!G.ponDon(a, S[1].id)); assert.ok(G.ponDon(a, S[0].id)); assert.ok(G.ponDon(a, S[1].id)); assert.deepEqual(G.dones(a), { ataque: 8 }); assert.ok(!G.ponDon(a, S[2].id));
  for (const d of S) G.avanza(a, d.que, d.n); const R = G.rango(a); assert.deepEqual([R.hechos, R.iv, R.huecos, R.sig], [S.length, 31, 3, null]);
});
test('linaje: las que no evolucionan tienen los mismos desafíos, y una partida guardada conserva lo suyo', () => {
  const { D, a, b, c, sola } = familia(), G = new Progreso(D, { seen: [a, b, c], especies: { [a]: { c: 3, gasto: 200, iv: { vida: 20 }, nodos: [], nat: [] } } }); assert.equal(G.suyos(sola).length, G.suyos(a).length); assert.equal(G.iv(a, 'vida'), 20); assert.ok(G.datos(a).des.includes('cambio_de_piel')); assert.equal(G.caramelos(a), 18);
  assert.equal(G.avanza(sola, 'nivel', 9).suma, 9); assert.equal(G.avanza(sola, 'nivel', 7).suma, 0); assert.equal(G.avanza(sola, 'nivel', 15).nuevos.length, 1);
});
test('linaje: qué cuenta un golpe', () => {
  const yo = { vida: 9 }, r = { vida: 0 }, q = { vida: 5 }, T = new Set(); assert.deepEqual(cuentaGolpes({ l: 0, c: yo }, [{ c: r, rival: true, dano: 5, critico: true, eficaz: true }, { c: q, rival: true, dano: 2 }, { c: q, rival: true, dano: 0, eficaz: true }], T), { remates: 1, eficaces: 1, criticos: 1 }); assert.equal(T.size, 0);
  assert.equal(cuentaGolpes({ l: 1, c: q }, [{ c: yo, rival: false, dano: 3 }], T), null); assert.ok(T.has(yo));
});
test('linaje: los dones cambian a la criatura y al motor', () => {
  const { D, a } = familia(), M = crearMotor(D, () => .5), G = new Progreso(D, {}), g = { D, M, prog: G, run: { mods: {}, esp: {}, car: {} }, team: [], talento: () => 0, mecha: () => 0, mk: (id, n, x) => M.crear(id, n, x), ...Linaje, mio: Crecer.mio, crecida: Crecer.crecida }, sin = g.mio(a, 10); assert.ok(!('linaje' in sin));
  g.cuentaLinaje(sin, 'combates', 25); const con = g.mio(a, 10); assert.ok(con.vidaMax > sin.vidaMax); assert.deepEqual(g.run.logros, [[a, 'codo_con_codo']]); assert.equal(g.run.esp[a], 10); const L = deLinaje(G, g.run.linaje); assert.equal(L.length, 1); assert.ok(L[0].hecha && L[0].de === 0 && L[0].a === 25);
  const at = D.criaturas[a].aprende.map(q => q.ataque).find(q => D.ataques[q].danos.length), r = M.crear(a, 60, { multAtaque: 99 }), pega = c => { c.vida = c.vidaMax; const b = M.batalla([c], [r]); M.actuar(b, { lado: 1, hueco: 0, ataque: D.basico, objetivo: 0 }); return c.vida; }; assert.ok(at); assert.equal(pega(M.crear(a, 10)), 0); const d = M.crear(a, 10); d.linaje = { aguanta: 1 }; assert.equal(pega(d), 1); d.aguantado = false; assert.equal(pega(d), 0);
});
test('linaje: la habilidad comprada pasa a ser la de cada forma, y lo que ya no se vende se devuelve', () => {
  const { D, a, b, c, m } = familia(), [h1, h2] = Object.keys(D.habilidades).filter(h => ![a, b, c].some(i => D.criaturas[i].habilidades.includes(h))); [[a, h1], [b, h1], [c, h2]].forEach(([f, h]) => { D.criaturas[f].desbloquea.habilidades = [{ id: h, caramelos: 8 }]; });
  const meta = { especies: { [a]: { c: 0, gasto: 9, iv: { vida: 1 }, nodos: ['ha_ya_no_existe'], nat: [], habilidad: 'ya_no_existe' } } }, G = new Progreso(D, meta); assert.equal(G.caramelos(a), 8); assert.equal(G.datos(a).gasto, 1); assert.deepEqual(G.datos(a).nodos, []);
  assert.ok(G.desbloquear(a, 'ha_' + h1)); assert.equal(G.nodos(a).filter(n => n.t === 'habilidad').length, 1); assert.deepEqual([a, b, c].map(f => G.genes(f).habilidad), [h1, h1, h2]); assert.ok(G.habilidades(c).includes(h2) && !G.habilidades(c).includes(h1)); assert.equal(G.estrena(a, b, 5, h1).habilidad, h1); assert.equal(G.estrena(b, c, 10, h1).habilidad, h2); assert.equal(G.estrena(b, c, 10, D.criaturas[b].habilidades[0]).habilidad, null);
  assert.ok(G.elegir(c, 'habilidad', h2)); assert.equal(G.datos(a).habilidad, null); assert.ok(G.elegir(c, 'habilidad', h2)); assert.equal(G.genes(a).habilidad, h1);
  for (const f of [a, b, c]) D.criaturas[f].desbloquea = { ataques: [], habilidades: [] }; const sin = new Progreso(D, { especies: { [a]: { c: 0, gasto: 3, iv: {}, nodos: ['at_' + m[0]], nat: [] } } }); assert.deepEqual(sin.datos(a).nodos, ['at_' + m[0]]);
});

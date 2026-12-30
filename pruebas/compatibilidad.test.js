// El motor nuevo con el paquete Umbral tiene que dar lo mismo que el motor y los datos de antes (pruebas/legado), tirada a tirada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { crearMotor as motorAntiguo } from './legado/reglas.js';
import { prepara } from './legado/progreso.js';
import { abreLegado, montar, legado, azar, resto } from './util.js';

const p = await abreLegado(), N = montar(p, undefined, { ...resto(), equipos: { ...resto().equipos, lista: Object.fromEntries(Object.entries(legado('equipos.json').lista).map(([k, { criaturas, ...f }]) => [k, f])) } }); N.captura = legado('ajustes.json').captura; // los porcentajes de captura han cambiado; la cuenta con una bola normal, no
N.combate = { ...N.combate, multDano: 1, multPropio: 1, criticoProb: 0, usaPP: false, cargaInicial: 1, cargaMax: 5, cargaPorRonda: 1, cargaAlRecibirGolpe: 1 }; // el motor de antes no tenía ventaja por tipo propio ni críticos, y gastaba carga en vez de PP
N.genes = { ...N.genes, equivale: { vida: .85, ataque: 4, defensa: 4.5, ataqueEsp: 4, defensaEsp: 4.5, velocidad: 6 } }; // los IV cuentan ahora la mitad
for (const a of Object.values(N.ataques)) a.pp = null;
const A = { ...legado('ajustes.json'), tipos: legado('tipos.json'), ataques: legado('ataques.json'), habilidades: legado('habilidades.json') };
A.criaturas = Object.fromEntries(legado('bestiario.json').filter(b => b.estado === 'lista').map(({ id, clave, ...c }) => [clave, { ...c, num: id }])); prepara(A.criaturas);
const relevantes = ['id', 'nivel', 'tipos', 'tipoGolpe', 'habilidad', 'vidaMax', 'vida', 'atk', 'def', 'ate', 'dfe', 'vel', 'carga', 'esquiva', 'muro', 'muroRondas', 'apoyos', 'racha', 'tormenta', 'ultimo', 'bloqueo', 'bloqueoRondas', 'aguantado'];
const foto = c => { const o = Object.fromEntries(relevantes.map(k => [k, c[k]])), e = k => c.estados ? c.estados[k]?.rondas ?? 0 : +c[k]; for (const k of ['quema', 'veneno', 'freno', 'animo', 'debil', 'provoca']) o[k] = e(k); o.tormenta = c.tormenta ?? c.espera; o.contra = c.contra || false; return o; };
const golpe = g => ({ c: g.c.id, dano: g.dano, absorbido: g.absorbido, fallo: g.fallo, inmune: !!g.inmune, aguanta: !!g.aguanta, toques: g.toques ?? 0, contra: g.contra ?? 0, espinas: g.espinas ?? 0, bloquea: g.bloquea ?? null, estados: g.estados ? [...g.estados].sort() : [g.quema && 'quema', g.envenena && 'veneno', g.frena && 'freno', g.debilita && 'debil'].filter(Boolean).sort() });
const efecto = e => ({ c: e.c.id, tipo: e.estado ?? { anima: 'animo' }[e.tipo] ?? e.tipo, valor: e.valor ?? 0 });
const suceso = e => e.quien ? { quien: e.quien, ataque: e.ataque, copiado: e.copiado ?? null, golpes: e.golpes.map(golpe), efectos: e.efectos.map(efecto), muro: !!e.muro, oscuro: !!(e.oscurece || e.campo) } : { tipo: e.estado ?? { finCampo: 'finOscuridad', aplazado: 'tormenta' }[e.tipo] ?? e.tipo, c: e.c?.id ?? null, dano: e.dano ?? 0, golpes: (e.golpes ?? []).map(golpe) };

test('el paquete Umbral no tiene ningún error ni aviso', () => assert.deepEqual(p.avisos, []));
test('las 38 fichas dicen lo mismo que antes', () => {
  assert.deepEqual(Object.keys(N.criaturas), Object.keys(A.criaturas)); assert.equal(N.numFichas, 151);
  for (const [k, a] of Object.entries(A.criaturas)) for (const q of Object.keys(a)) if (!['estado', 'sprite', 'exp', 'subidas', 'desbloquea'].includes(q)) // la progresión de fuera de la run cambió a caramelos
    assert.deepEqual(N.criaturas[k][q], a[q], `${k}.${q}`);
});
test('tabla de tipos, textos y números de los movimientos', () => {
  for (const [t, a] of Object.entries(A.tipos)) assert.deepEqual(N.tipos[t].contra, a.contra, t);
  assert.deepEqual(Object.keys(N.ataques), Object.keys(A.ataques));
  for (const [k, a] of Object.entries(A.ataques)) for (const q of ['nombre', 'tipo', 'coste', 'costeMin', 'categoria', 'alcance', 'texto', 'golpes', 'muroPct', 'cura', 'daCarga']) assert.deepEqual(N.ataques[k][q], a[q], `${k}.${q}`);
});
test('reparto: iniciales, primeros encuentros, jefes y entrenadores', () => {
  const P = legado('partida.json').partidaDemo, E = legado('equipos.json').lista; assert.deepEqual(N.partidaDemo.jefes.lista, P.jefes.lista); for (const k in E) assert.deepEqual(N.entrenadores.lista[k], E[k]); assert.deepEqual({ ...N.partidaDemo.starters }, P.starters);
});
test('3.000 combates con las mismas tiradas: cada golpe, estado y elección de la IA coinciden', () => {
  const ids = Object.keys(A.criaturas), movs = Object.keys(A.ataques), habs = Object.keys(A.habilidades), vistos = new Set(), usadas = new Set();
  const reliquias = [{}, { 'combate.quemaduraTurnos': 4, 'combate.oscuridadRondas': 3 }, { cometa_conserva_1: true, 'ataques.destello.multOscuras': 2 }, { 'ataques.almena.muroPct': .3, 'ataques.derrumbe.potenciaVidaPerdida': 34, 'combate.cargaInicial': 2 }];
  for (let n = 0; n < 3000; n++) {
    const ra = azar(n), rn = azar(n), MA = motorAntiguo(A, ra), MN = crearMotor(N, rn), el = azar(n + 1e6), uno = L => L[Math.floor(el() * L.length)];
    const plan = Array.from({ length: 4 }, (_, i) => { const id = uno(ids), nivel = 1 + Math.floor(el() * 9); return [id, nivel, { ataques: ['golpe', uno(movs), uno(movs), uno(movs)], habilidad: uno(habs), jefe: i === 2 && el() < .2, entrenador: el() < .3, multVida: el() < .3 ? 1.6 : 1, mods: i < 2 ? uno(reliquias) : {} }]; });
    const hace = M => plan.map(([id, nivel, x]) => M.entrar(M.crear(id, nivel, { ...x, ...M.tirarGenes(1) }))), a = hace(MA), b = hace(MN); assert.deepEqual(b.map(foto), a.map(foto));
    const ba = MA.batalla(a.slice(0, 2), a.slice(2)), bn = MN.batalla(b.slice(0, 2), b.slice(2));
    for (let r = 0; r < 14; r++) {
      const vivos = L => L.map(c => c.vida > 0 ? c : null); ba.lados = [vivos(a.slice(0, 2)), vivos(a.slice(2))]; bn.lados = [vivos(b.slice(0, 2)), vivos(b.slice(2))]; if (ba.lados.some(l => !l.some(Boolean))) break;
      const ia = MA.intenciones(ba), ib = MN.intenciones(bn); assert.deepEqual(ib, ia, `IA, combate ${n}, ronda ${r}`);
      const mios = ba.lados[0].map((c, i) => c && { i, ataque: uno(c.ataques), objetivo: el() < .5 ? 0 : 1 }).filter(Boolean);
      for (const m of mios) assert.deepEqual(MN.prever(bn, { lado: 0, hueco: m.i, ...m }), MA.prever(ba, { lado: 0, hueco: m.i, ...m }), `previsión de ${m.ataque}`);
      const acc = (L, I) => [...mios.map(m => ({ c: L[0][m.i], ataque: m.ataque, objetivo: m.objetivo })), ...I.map((q, i) => q && { c: L[1][i], ...q }).filter(Boolean)];
      const ea = MA.ronda(...ba.lados, acc(ba.lados, ia), ba.campo), eb = MN.ronda(...bn.lados, acc(bn.lados, ib), bn.campo);
      assert.deepEqual(eb.map(suceso), ea.map(suceso), `combate ${n}, ronda ${r}`); assert.deepEqual(b.map(foto), a.map(foto), `criaturas, combate ${n}, ronda ${r}`); assert.deepEqual(bn.campo, ba.campo);
      for (const e of ea) if (e.ataque) vistos.add(e.ataque); a.forEach(c => usadas.add(c.habilidad)); for (const i of [2, 3]) if (a[i].vida > 0 && a[i].vida < a[i].vidaMax) assert.equal(MN.probCaptura(b[i], bn.campo), MA.probCaptura(a[i], ba.campo));
    }
    assert.equal(rn(), ra(), 'las dos versiones han hecho el mismo número de tiradas');
  }
  assert.deepEqual(movs.filter(m => !vistos.has(m)), [], 'todos los movimientos se han usado'); assert.equal(usadas.size, habs.length);
});

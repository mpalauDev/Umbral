// Modo trucos: cada uno hace lo que dice y solo lo nota el equipo del jugador
import test from 'node:test';
import assert from 'node:assert/strict';
import { abre, azar, montar } from './util.js';
import { crearMotor } from '../motor/motor.js';
import { DIOS, Trucos, modsTrucos } from '../roguelike/trucos.js';
const D = montar(await abre('umbral')), ids = Object.keys(D.criaturas).filter(i => D.criaturas[i].ataques.some(a => D.ataques[a].danos.length));
const pegon = id => D.criaturas[id].ataques.find(a => D.ataques[a].danos.length);
const pelea = (activos, semilla = 1) => { const M = crearMotor(D, azar(semilla)), yo = M.crear(ids[0], 1, { mods: modsTrucos(activos) }), rival = M.crear(ids[7], 60, { jefe: true }); M.entrar(yo); M.entrar(rival); return { M, yo, rival, b: M.batalla([yo, null], [rival, null]), a: pegon(ids[0]), r: pegon(ids[7]) }; };

test('daño infinito derriba a cualquiera, con muro, y la previsión lo dice', () => {
  const { M, yo, rival, b, a } = pelea({ dano: 1, acierto: 1 }); rival.muro = 999; assert.equal(M.prever(b, { lado: 0, hueco: 0, ataque: a, objetivo: 0 })[0].dano, rival.vida);
  const ev = M.actuar(b, { lado: 0, hueco: 0, ataque: a, objetivo: 0 }); assert.equal(rival.vida, 0); assert.ok(!ev.golpes[0].inmune); assert.ok(yo.vida > 0);
});
test('daño infinito también vence a un tipo inmune', () => {
  const M = crearMotor(D, azar(3)), casos = Object.keys(D.ataques).filter(a => D.ataques[a].danos.length && D.ataques[a].alcance === 'uno' && D.tipos[D.ataques[a].tipo]).flatMap(a => { const j = ids.find(j => !M.mult(D.ataques[a].tipo, D.criaturas[j].tipos)); return j ? [[a, j]] : []; }); assert.ok(casos.length);
  for (const [a, j] of casos) { const q = M.crear(j, 30), pega = t => M.actuar(M.batalla([M.crear(ids[0], 1, { ataques: [a], mods: modsTrucos(t) }), null], [q, null]), { lado: 0, hueco: 0, ataque: a, objetivo: 0 }).golpes[0]; if (D.ataques[a].retraso) continue; assert.equal(pega({ acierto: 1 }).inmune, true); assert.equal(q.vida, q.vidaMax); assert.ok(!pega({ dano: 1, acierto: 1 }).inmune); assert.equal(q.vida, 0); }
});
test('inmortal no pierde vida ni por golpes ni por estados', () => {
  const { M, yo, rival, b, r } = pelea({ inmortal: 1 }); for (const s of D.ordenEstados) M.estados.pon(yo, s, rival);
  for (let i = 0; i < 30; i++) { M.descansa(rival); M.actuar(b, { lado: 1, hueco: 0, ataque: r, objetivo: 0 }); M.finRonda(b); } assert.equal(yo.vida, yo.vidaMax);
});
test('primero va antes que un rival mucho más rápido', () => {
  const orden = t => { const { M, b, a, r } = pelea(t); return M.orden(b, [{ lado: 1, hueco: 0, ataque: r, objetivo: 0 }, { lado: 0, hueco: 0, ataque: a, objetivo: 0 }])[0].lado; }; assert.equal(orden({}), 1); assert.equal(orden({ primero: 1 }), 0);
});
test('no fallar nunca atraviesa la esquiva', () => {
  const golpe = t => { const { M, rival, b, a } = pelea(t); rival.jefe = false; rival.esquiva = true; return M.actuar(b, { lado: 0, hueco: 0, ataque: a, objetivo: 0 }).golpes[0].fallo; }; assert.equal(golpe({}), true); assert.equal(golpe({ acierto: 1 }), false);
});
test('PP infinitos no gasta usos', () => { const { M, yo, b, a } = pelea({ pp: 1 }), antes = M.ppQuedan(yo, a); M.actuar(b, { lado: 0, hueco: 0, ataque: a, objetivo: 0 }); assert.equal(M.ppQuedan(yo, a), antes); });
test('se encienden y se apagan, y la partida queda apuntada', () => {
  const g = Object.assign(Object.create(Trucos), { meta: {}, run: { mods: { 'entrenador.critico': .1 } }, save() { } });
  g.ponTrucos(); assert.equal(g.run.trucos, undefined); assert.equal(g.cambiaTruco('dios'), true); assert.ok(DIOS.every(i => g.truco(i) && g.run.mods['truco.' + i])); assert.equal(g.run.trucos, 1);
  g.cambiaTruco('inmortal'); assert.equal(g.truco('inmortal'), false); g.cambiaTruco('dios'); g.cambiaTruco('dios'); assert.deepEqual(g.run.mods, { 'entrenador.critico': .1 }); assert.equal(g.run.trucos, 1);
});

// Mejoras del entrenador en combate: cuáles se enseñan y cuándo avisa el motor de que una se ha notado
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { reglasDe, pasivasDe } from '../roguelike/lecciones.js';
import { ganchosLugares } from '../roguelike/lugares.js';
import { activas } from '../roguelike/activas.js';
import { RASGOS, ganchosRasgo, nuevoCombate } from '../roguelike/rasgos.js';
import { abre, montar, azar, J } from './util.js';
const K = J('roguelike/entrenador.json'), D0 = montar(await abre('umbral')), B0 = Object.values(D0.criaturas)[0], base = D0.ataques[D0.basico];
const mov = ({ tipo = 'normal', precision = 100, mas = [], dano = true } = {}) => { const d = { ...base.dano, power: 60 }, f = { use: [], hit: [], after: [] }; for (const e of mas) f[e.phase].push({ chance: null, target: 'target', ...e }); return { ...base, tipo, alcance: 'uno', precision, categoria: 'fisico', pp: 20, efectos: dano ? [d, ...mas] : mas, dano: dano ? d : null, danos: dano ? [d] : [], fases: f }; };
const A1 = { golpe: mov(), fuego: mov({ tipo: 'fuego' }), dudoso: mov({ precision: 60 }), quema: mov({ mas: [{ effect: 'apply_status', phase: 'hit', status: 'quema', chance: .4 }] }), sube: mov({ dano: false, mas: [{ effect: 'modify_stat', phase: 'use', target: 'self', stat: 'attack', stages: 1 }] }) };
const cria = t => ({ ...B0, id: t, tipos: [t], tipoGolpe: 'normal', evoluciones: [] });
const con = (prob = 0) => ({ ...D0, combate: { ...D0.combate, varianza: 0, criticoProb: prob }, ataques: { ...D0.ataques, ...A1 }, criaturas: { volador: cria('volador'), fantasma: cria('fantasma') } });
function combate({ ent = {}, tira = () => .5, prob = 0, rival = 'volador', pasivas = {}, rasgo } = {}) {
  const M = crearMotor(con(prob), tira, rasgo), mods = { 'entrenador.pasivas': { ...pasivasDe(K, ent), ...pasivas }, 'entrenador.clases': reglasDe(K, ent) };
  const pon = (id, m) => M.recarga(M.entrar(M.crear(id, 20, { ataques: Object.keys(A1), mods: m, multVida: 40 }))), A = [pon('volador', mods), pon('volador', mods)], F = [pon(rival, {}), pon(rival, {})], b = M.batalla(A, F);
  return { M, A, F, b, usa: (ataque, lado = 0) => M.actuar(b, { lado, hueco: 0, ataque, objetivo: 0 }) };
}
const de = g => (g.mejoras ?? []).map(m => `${m.fuente}${m.fuerte ? '!' : ''}`).sort().join();

test('un crítico tuyo enciende la mejora que lo hace más fácil; uno rival y un golpe normal, no', () => {
  const c = combate({ ent: { precision: 1 }, prob: 1 }), ev = c.usa('golpe'); assert.ok(ev.golpes[0].critico); assert.equal(de(ev.golpes[0]), 'clase.precision!');
  const r = c.usa('golpe', 1); assert.ok(r.golpes[0].critico); assert.equal(de(r.golpes[0]), ''); assert.equal(de(combate({ ent: { precision: 1 } }).usa('golpe').golpes[0]), '');
  assert.equal(de(combate({ prob: 1, pasivas: ganchosLugares({ ganadas: ['trueno'] }) }).usa('golpe').golpes[0]), 'pasiva.trueno!');
});
test('la puntería solo se nota si sin ella el golpe habría fallado', () => {
  assert.equal(de(combate({ ent: { precision: 2 }, tira: () => .5 }).usa('dudoso').golpes[0]), ''); assert.equal(de(combate({ ent: { precision: 2 }, tira: () => .7 }).usa('dudoso').golpes[0]), 'clase.precision!');
  assert.ok(combate({ tira: () => .7 }).usa('dudoso').golpes[0].fallo);
});
test('lo que solo suma se apunta como suave, y solo con los ataques a los que les toca', () => {
  assert.equal(de(combate({ ent: { elemental: 1 } }).usa('fuego').golpes[0]), 'clase.elemental'); assert.equal(de(combate({ ent: { elemental: 1 } }).usa('golpe').golpes[0]), '');
  const c = combate({ ent: { agilidad: 1 } }); assert.equal(de(c.usa('golpe').golpes[0]), 'clase.agilidad'); assert.equal(de(c.usa('golpe').golpes[0]), ''); assert.equal(de(combate({ ent: { area: 1 } }).usa('golpe').golpes[1]), 'clase.area');
});
test('estados, subidas, curas, inmunidades y principio del combate', () => {
  assert.equal(de(combate({ ent: { elemental: 2 }, tira: () => .5 }).usa('quema').golpes[0]), 'clase.elemental!'); assert.equal(de(combate({ ent: { bufos: 2 } }).usa('sube')), 'clase.bufos'); assert.equal(de(combate({ ent: { precision: 3 }, rival: 'fantasma' }).usa('golpe').golpes[0]), 'clase.precision!');
  const c = combate({ ent: { chupavidas: 1 } }); assert.equal(de(c.usa('golpe')), ''); c.A[0].vida = 10; assert.equal(de(c.usa('golpe')), 'clase.chupavidas');
  const a = combate({ ent: { agilidad: 2 } }); assert.equal(de(a.M.llegada(a.b, a.A[0])), 'clase.agilidad!');
  const q = combate({ ent: { elemental: 3 } }); q.M.estados.pon(q.F[0], 'quema', q.A[0]); assert.equal(de(q.M.finRonda(q.b)), 'clase.elemental');
});
test('prever y decidir no encienden nada ni cambian el azar', () => {
  const ent = { precision: 4, elemental: 3, area: 3, chupavidas: 2 }, juega = espia => { const c = combate({ ent, prob: .1, tira: azar(5) }), L = []; for (let i = 0; i < 12; i++) { if (espia) c.M.prever(c.b, { lado: 0, hueco: 0, ataque: 'fuego', objetivo: 0 }); L.push(c.usa(['golpe', 'fuego', 'quema'][i % 3]).golpes.map(g => [g.dano, !!g.critico])); } return L; };
  assert.deepEqual(juega(true), juega(false));
});
test('qué se enseña: clases, rasgo de combate y pasivas; lo gastado, apagado', () => {
  const clases = [{ id: 'precision', nombre: 'Precisión', icono: 'ojo', color: '#e0a0ff', nivel: 2, max: 5, textos: ['a', 'b'] }, { id: 'area', nivel: 0 }], run = { entrenador: 'basal', planta: 0, origen: { pasiva: 'piel' }, lugares: { ganadas: ['trueno'] } }; nuevoCombate(run);
  const L = activas(run, clases); assert.deepEqual(L.map(m => m.fuente), ['clase.precision', 'rasgo', 'pasiva.piel', 'pasiva.trueno']); assert.equal(L[1].gastada, false); assert.ok(L.every(m => m.nombre && m.icono && m.color && m.textos.length));
  assert.equal(activas({ entrenador: 'duna' }, []).length, 0, 'un rasgo de tienda no sale');
  const g = { run, team: [{ vida: 100, vidaMax: 100 }], battle: { n: 0, luceRasgo() { this.n++; } } }; ganchosRasgo(g).dano({}, g.team[0], 50, {}); assert.equal(g.battle.n, 1); assert.equal(activas(run, clases)[1].gastada, true); assert.ok(RASGOS.basal);
});

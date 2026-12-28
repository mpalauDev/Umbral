// Mejoras de entrenador, ventaja por tipo propio y golpes críticos
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { abierta, vale, dice, modsEntrenador, ofreceMejoras, proxima } from '../roguelike/lecciones.js';
import { abre, montar, azar, J } from './util.js';
const K = J('roguelike/entrenador.json'), D = montar(await abre('umbral')), cero = {}, todo = { combates: 1e3, criticos: 1e3, especies: 1e3, planta: 6, partidas: 1e3 };

// Un movimiento de daño fijo, físico, contra alguien neutro a su tipo, en una criatura de ese tipo y en otra que no lo es
const ficha = (id, tipos) => ({ ...D.criaturas[Object.keys(D.criaturas)[0]], id, tipos, tipoGolpe: 'normal' });
const O = { ...D, criaturas: { fuego: ficha('fuego', ['fuego']), lucha: ficha('lucha', ['lucha']), normal: ficha('normal', ['normal']), planta: ficha('planta', ['planta']) } };
const mov = Object.entries(D.ataques).map(([id, a]) => ({ ...a, id })).find(a => a.tipo === 'fuego' && a.dano && a.categoria === 'fisico' && !a.dano.terms?.length && !a.dano.multipliers?.length && a.coste <= 5);
const duelo = (a, b, { mods, defMods, tira = () => .5 } = {}) => { const M = crearMotor(O, tira), A = M.crear(a, 20, { ataques: [D.basico, mov.id], mods }), B = M.crear(b, 20, { mods: defMods, multVida: 50 }); A.carga = 5; A.habilidad = B.habilidad = null; return { M, A, B, campo: M.campo(), dano: op => M.dano(A, B, mov.id, M.campo(), { azar: false, ...op }) }; };
const cerca = (a, b) => assert.ok(Math.abs(a - b) < .06, `${a} no es ${b}`);

test('un ataque del propio tipo pega 1,5 veces más, y la mejora suma un 10%', () => {
  const con = duelo('fuego', 'normal').dano(), sin = duelo('lucha', 'normal').dano(); cerca(con / sin, 1.5);
  cerca(duelo('fuego', 'normal', { mods: { 'entrenador.propio': .1 } }).dano() / con, 1.1); assert.equal(duelo('lucha', 'normal', { mods: { 'entrenador.propio': .1 } }).dano(), sin);
});
test('crítico: 1,5 veces, sin contar el ataque bajado ni la defensa subida', () => {
  const d = duelo('fuego', 'normal'), n = d.dano(); cerca(d.dano({ critico: true }) / n, 1.5); d.A.etapas.atk = -2; d.B.etapas.def = 2; cerca(d.dano({ critico: true }) / n, 1.5); d.A.etapas.atk = 2; assert.ok(d.dano({ critico: true }) > n * 1.6);
});
test('crítico: sale 1 de cada 24 veces, y la mejora suma 10 puntos', () => {
  for (const [mods, p] of [[{}, 1 / 24], [{ 'entrenador.critico': .1 }, 1 / 24 + .1]]) { const d = duelo('fuego', 'normal', { mods, tira: azar(7) }); let n = 0; for (let i = 0; i < 6000; i++) { d.A.carga = 5; d.B.vida = d.B.vidaMax; d.B.estados = {}; n += !!d.M.nucleo.actuar(d.A, d.B, D.basico, d.campo).golpes[0].critico; } assert.ok(Math.abs(n / 6000 - p) < .015, `${n / 6000} con ${p}`); }
});
test('las demás mejoras de combate: daño muy eficaz, aguante y velocidad', () => {
  const e = duelo('lucha', 'planta').dano(); cerca(duelo('lucha', 'planta', { mods: { 'entrenador.eficaz': .08 } }).dano() / e, 1.08); cerca(duelo('lucha', 'planta', { defMods: { 'entrenador.aguante': .15 } }).dano() / e, .85);
  const d = duelo('fuego', 'normal', { defMods: { 'entrenador.velocidad': .08 } }); assert.equal(d.M.ordenar([{ c: d.A, ataque: D.basico }, { c: d.B, ataque: D.basico }])[0].c, d.B);
});
test('mejoras: al principio solo hay tres, se abren con el progreso y no pasan del máximo', () => {
  assert.deepEqual(ofreceMejoras(K, {}, cero, azar(1)).map(m => m.efecto).sort(), ['critico', 'propio', 'regenera']);
  assert.ok(K.lista.every(m => abierta(m, todo))); assert.equal(proxima(K, todo), null); assert.equal(proxima(K, { combates: 9 }).pide.que, 'combates');
  for (let s = 1; s < 40; s++) { const L = ofreceMejoras(K, { aliento: K.max }, todo, azar(s)); assert.equal(new Set(L).size, 3); assert.ok(!L.some(m => m.id === 'aliento')); }
  assert.equal(ofreceMejoras(K, Object.fromEntries(K.lista.map(m => [m.id, K.max])), todo, azar(1)).length, 0);
});
test('mejoras: datos completos y lo que lee el motor', () => {
  for (const m of K.lista) { assert.equal(m.valores.length, K.max, m.id); assert.ok(!/undefined|\{v\}/.test(dice(m, K.max)), m.id); assert.ok(m.icono && m.color, m.id); }
  assert.equal(new Set(K.lista.map(m => m.efecto)).size, K.lista.length); assert.ok(K.combate.every(e => K.lista.some(m => m.efecto === e)));
  assert.deepEqual(modsEntrenador(K, { ojo_critico: 2, aliento: 1 }), { 'entrenador.critico': .2 }); assert.equal(vale(K, { aliento: 1 }, 'regenera'), 3); assert.equal(vale(K, undefined, 'regenera'), 0);
});

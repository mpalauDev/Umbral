// Los efectos componibles, con el paquete de ejemplo: precisión, usos, probabilidad, etapas, estados, campo, formas y habilidades.
import test from 'node:test';
import assert from 'node:assert/strict';
import { crearMotor } from '../motor/motor.js';
import { EFECTOS, registraEfecto } from '../motor/efectos.js';
import { evolucionQueToca, REQUISITOS } from '../motor/evolucion.js';
import { puedeAprender, deVersion, METODOS } from '../motor/aprendizaje.js';
import { cumple } from '../motor/condiciones.js';
import { abre, montar, azar } from './util.js';
const p = await abre('ejemplo'), D = montar(p);
const duelo = (a, b, ataquesA, tira = () => .5, ataquesB = ['toque'], O = D) => { const M = crearMotor(O, tira), A = M.entrar(M.crear(a, 5, { ataques: ['toque', ...ataquesA] })), B = M.entrar(M.crear(b, 5, { ataques: ataquesB })); A.carga = B.carga = 5; return { M, A, B, campo: M.campo(), usa(id) { return M.nucleo.actuar(A, B, id, this.campo, { rivales: [B], aliados: [A] }); }, cierra() { return M.nucleo.finRonda([A], [B], this.campo); } }; };

test('precisión: acierta por debajo y falla por encima', () => {
  assert.equal(duelo('cubo', 'cono', ['canto_afilado'], () => .79).usa('canto_afilado').golpes[0].fallo, false); const d = duelo('cubo', 'cono', ['canto_afilado'], () => .81), g = d.usa('canto_afilado').golpes[0]; assert.equal(g.fallo, true); assert.equal(d.B.vida, d.B.vidaMax);
});
test('las etapas de precisión y evasión cambian el acierto', () => { const d = duelo('cubo', 'cono', ['canto_afilado'], () => .7); d.B.etapas.evasion = 2; assert.equal(d.usa('canto_afilado').golpes[0].fallo, true); });
test('usos: se gastan, y sin ellos se usa el básico', () => { const d = duelo('cubo', 'cono', ['desplegar'], () => .5); d.A.pp.desplegar = 1; d.usa('desplegar'); assert.equal(d.A.pp.desplegar, 0); assert.ok(!d.M.legales(d.A).includes('desplegar')); assert.equal(d.usa('desplegar').ataque, 'toque'); d.M.entrar(d.A); assert.equal(d.A.pp.desplegar, 0, 'el combate siguiente empieza con lo que quedaba'); d.M.daPP(d.A, 2); assert.equal(d.A.pp.desplegar, 2); d.M.daPP(d.A, 9); assert.equal(d.A.pp.desplegar, 3, 'nunca más del máximo'); d.A.pp.desplegar = 0; d.M.descansa(d.A); assert.equal(d.A.pp.desplegar, 3); });
test('un efecto con probabilidad solo entra cuando toca', () => { for (const [t, ok] of [[.29, true], [.31, false]]) { const d = duelo('esfera', 'cono', ['nota_grave'], () => t); d.usa('nota_grave'); assert.equal(d.M.estados.tiene(d.B, 'sueno'), ok); } });
test('estado nuevo: quita el turno, hace daño por ronda y caduca', () => {
  const d = duelo('cubo', 'cono', [], () => .4); d.M.estados.pon(d.A, 'sueno'); assert.equal(d.usa('toque').pierde, 'sueno'); d.M.estados.pon(d.B, 'mancha'); const L = [1, 2, 3].map(() => { const v = d.B.vida, e = d.cierra().find(q => q.estado === 'mancha'); assert.equal(v - e.dano, d.B.vida); return e.dano; }); assert.ok(L[0] < L[1] && L[1] < L[2]); assert.ok(!d.M.estados.tiene(d.B, 'mancha')); });
test('varios golpes, drenaje, cura, limpieza y etapas en un mismo combate', () => {
  let d = duelo('cubo', 'cono', ['rafaga'], () => .5); assert.equal(d.usa('rafaga').golpes[0].toques, 3);
  d = duelo('cono', 'cubo', ['sorbo', 'goma'], () => .5); d.A.vida = 10; const ev = d.usa('sorbo'); assert.equal(d.A.vida, 10 + Math.round(ev.golpes[0].dano / 2)); d.M.estados.pon(d.A, 'sueno'); d.M.estados.pon(d.A, 'mancha'); const v = d.A.vida; d.usa('goma'); assert.ok(d.A.vida > v); assert.equal(d.M.estados.activos(d.A).length, 0);
  d = duelo('cono', 'cubo', ['borron'], () => .1); d.usa('borron'); assert.equal(d.B.etapas.precision, -1); assert.ok(d.M.estados.tiene(d.B, 'mancha'));
});
test('efecto de campo: sube el daño del movimiento y de la habilidad que lo piden', () => { const d = duelo('esfera', 'cono', ['acorde', 'sala_vacia']), dano = () => d.M.dano(d.A, d.B, 'acorde', d.campo, { azar: false }), antes = dano(); d.usa('sala_vacia'); assert.equal(d.campo.eco, 4); assert.equal(d.A.etapas.evasion, 1); assert.ok(Math.abs(dano() / antes - 1.5) < .05); });
test('forma alternativa: cambia estadísticas y nombre, guarda la proporción de vida y se deshace', () => { const d = duelo('cubo', 'cono', ['desplegar']), atk = d.A.atk, max = d.A.vidaMax; d.A.vida = Math.round(max / 2); d.usa('desplegar'); assert.equal(d.A.id, 'cubo:abierto'); assert.ok(d.A.atk > atk); assert.ok(Math.abs(d.A.vida / d.A.vidaMax - .5) < .02); assert.equal(d.A.etapas.atk, 1); d.M.entrar(d.A); assert.equal(d.A.id, 'cubo'); assert.equal(d.A.atk, atk); });
test('habilidades por gancho: inmunidad, daño de contacto y cura por ronda', () => {
  let d = duelo('esfera', 'esfera', ['nana_lenta'], () => .1); d.B.habilidad = 'oido_fino'; d.usa('nana_lenta'); assert.ok(!d.M.estados.tiene(d.B, 'sueno'));
  d = duelo('cubo', 'cubo', []); d.B.habilidad = 'cantos_vivos'; assert.ok(d.usa('toque').golpes[0].espinas > 0); d.A.habilidad = 'papel_secante'; const v = d.A.vida; d.cierra(); assert.ok(d.A.vida > v);
});
test('una pasiva que pide un clima cuenta para decidir quién actúa antes', () => {
  const h = { nombre: 'x', texto: '', ganchos: { stat: [{ hook: 'stat', stat: 'speed', when: { field: 'eco' }, multiply: 3 }], priority: [{ hook: 'priority', when: { field: 'calma' }, add: 1 }] } }, M = crearMotor({ ...D, habilidades: { ...D.habilidades, con_eco: h } }, () => .5), id = Object.keys(D.criaturas)[0];
  const A = M.crear(id, 5), B = M.crear(id, 5); A.habilidad = 'con_eco'; B.habilidad = null; A.vel = 10; B.vel = 20; const primero = campo => M.ordenar([{ c: A, ataque: M.basico }, { c: B, ataque: M.basico }], campo)[0].c;
  assert.equal(primero({}), B); assert.equal(primero({ eco: 2 }), A); assert.equal(primero({ calma: 1 }), A);
});
test('un efecto nuevo se añade registrándolo, sin tocar el motor', () => {
  registraEfecto('prueba_mitad', { params: [], aplica(x, e, c) { c.vida = Math.ceil(c.vida / 2); } }); const O = { ...D, ataques: { ...D.ataques, m: { ...D.ataques.nana_lenta, precision: null, fases: { use: [], hit: [{ effect: 'prueba_mitad', chance: null }], after: [] } } } }, d = duelo('cubo', 'cono', ['m'], undefined, undefined, O); d.usa('m'); assert.equal(d.B.vida, Math.ceil(d.B.vidaMax / 2)); delete EFECTOS.prueba_mitad;
});
test('500 combates de la IA con el ejemplo acaban sin números rotos', () => {
  const ids = Object.keys(D.criaturas); for (let n = 0; n < 500; n++) { const r = azar(n), M = crearMotor(D, r), u = L => L[Math.floor(r() * L.length)], E = Array.from({ length: 4 }, () => { const id = u(ids); return M.entrar(M.crear(id, 1 + Math.floor(r() * 9), { ataques: [...new Set(['toque', u(Object.keys(D.ataques)), u(Object.keys(D.ataques))])], habilidad: u(Object.keys(D.habilidades)) })); });
    const b = M.batalla(E.slice(0, 2), E.slice(2)); for (let k = 0; k < 40; k++) { b.lados = [E.slice(0, 2), E.slice(2)].map(L => L.map(c => c.vida > 0 ? c : null)); if (b.lados.some(l => !l.some(Boolean))) break; const I = M.intenciones(b), J = M.intenciones({ ...b, lados: [b.lados[1], b.lados[0]] }); M.ronda(...b.lados, [...J.map((q, i) => q && { c: b.lados[0][i], ...q }), ...I.map((q, i) => q && { c: b.lados[1][i], ...q })].filter(Boolean), b.campo); for (const c of E) assert.ok(Number.isFinite(c.vida) && c.vida >= 0 && c.vida <= c.vidaMax && Number.isFinite(c.atk) && c.carga >= 0, JSON.stringify(c)); } }
});
test('aprendizaje: cada método pide lo suyo y las versiones cambian los movimientos', () => {
  const f = (m, x = {}) => ({ move_id: 'm', acquisition_method: m, ...x });
  assert.ok(puedeAprender(f('level_up', { acquisition_level: 5 }), { nivel: 5 })); assert.ok(!puedeAprender(f('level_up', { acquisition_level: 5 }), { nivel: 4 }));
  assert.ok(puedeAprender(f('training_item', { additional_conditions: { item: 'cinta' } }), { nivel: 1, item: 'cinta' })); assert.ok(!puedeAprender(f('training_item', { additional_conditions: { item: 'cinta' } }), { nivel: 1, item: 'otra' }));
  assert.ok(puedeAprender(f('breeding'), { nivel: 1, padres: [{ ataques: ['m'] }] })); assert.ok(!puedeAprender(f('breeding'), { nivel: 1, padres: [{ ataques: [] }] }));
  assert.ok(puedeAprender(f('tutor', { additional_conditions: { tutor: 'refugio' } }), { nivel: 1, tutor: 'refugio' })); assert.ok(!puedeAprender(f('special_event', { additional_conditions: { event: 'feria' } }), { nivel: 1 })); assert.ok(puedeAprender(f('evolution'), { nivel: 1 }));
  const n = v => deVersion(p.tablas.learnsets, v).filter(r => r.creature_id === 'esfera').map(r => r.move_id); assert.ok(!n('1.0').includes('nana_lenta')); assert.ok(n('2.0').includes('nana_lenta'));
  const sabe = v => JSON.stringify(montar(p, v).criaturas.esfera.aprende); assert.ok(!sabe('1.0').includes('nana_lenta')); assert.ok(sabe('2.0').includes('nana_lenta'));
});
test('evolución: se cumplen todas las condiciones de la primera salida que toca', () => {
  const S = [{ a: 'x', condiciones: [{ kind: 'level', value: 5 }, { kind: 'knows_move', value: 'm' }] }, { a: 'y', condiciones: [{ kind: 'item', value: 'brasa' }] }]; assert.equal(evolucionQueToca(S, { nivel: 5, criatura: { ataques: ['m'] } }), 'x'); assert.equal(evolucionQueToca(S, { nivel: 5, criatura: { ataques: [] } }), null); assert.equal(evolucionQueToca(S, { nivel: 1, objeto: 'brasa', criatura: { ataques: [] } }), 'y'); assert.ok(REQUISITOS.condition && METODOS.tutor);
});
test('condiciones: any, not y comparaciones', () => { const x = { self: { vida: 30, vidaMax: 100, ataques: [], tipos: ['forma'], estados: {} }, campo: { eco: 2 } }; assert.ok(cumple({ 'self.hp': { lt: .5 }, field: 'eco' }, x)); assert.ok(!cumple({ 'self.hp': { gt: .5 } }, x)); assert.ok(cumple({ any: [{ 'self.hp': { gt: .5 } }, { 'self.type': 'forma' }] }, x)); assert.ok(cumple({ not: { field: 'otro' } }, x)); });

// Registro de efectos componibles. Un movimiento es una lista de efectos en datos; aquí está qué hace cada clase de efecto, una vez.
// Fases: 'use' al lanzarlo, 'hit' en cada rival al que acierta, 'after' cuando ya ha pegado. "damage" lo resuelve el motor (motor.js).
// Cada efecto recibe (x, e): x = { m: piezas del motor, atq, def, blancos, campo, aliados, hecho, ev, golpe, id }; e = { effect, target, ...params }.
import { CAMPO, sumaEtapa } from './estadisticas.js';
const mitad = c => c.jefe ? 2 : 1;
export const EFECTOS = {
  damage: { params: ['power', 'terms', 'multipliers', 'hits', 'pierce_shield', 'delay',
    // needs: condición sin la que falla. crash: parte de su vida que pierde si falla. fixed: vida exacta que quita. always_crit: siempre crítico
    // attack_from: con qué pega (defense: su defensa; target: el ataque del rival; best: su mejor ataque). defend_with: 'defense', se mide con la defensa física
    // ignores_ability, ignores_immunity, pierce_dodge: no le para la habilidad, el tipo inmune o una protección. thaws: estados que se quita al usarlo
    // sure_when, instant_when, priority_when: condición con la que no falla, cae sin esperar o golpea antes
    'needs', 'crash', 'fixed', 'always_crit', 'attack_from', 'defend_with', 'ignores_ability', 'ignores_immunity', 'pierce_dodge', 'thaws', 'sure_when', 'instant_when', 'priority_when'] },

  // Cura una parte de la vida. fatigue: cada uso de una misma criatura en el combate cura menos que el anterior
  // delay: rondas que tarda en llegar
  heal: { params: ['fraction', 'fatigue', 'delay'], pide: ['fraction'], ia: 5, usa: (x, e, c) => 1 - c.vida / c.vidaMax > .3 ? .7 : 0,
    antes(x, e) { e.fatigue !== false && (x.fuerza = x.m.C.fatiga ** x.atq.apoyos++); },
    aplica(x, e, c) { if (e.delay) { c.deseo = { n: e.delay + 1, v: Math.round(x.m.valor(x.atq, e.fraction) * (e.fatigue !== false ? x.fuerza : 1) * c.vidaMax / mitad(c)) }; return; } const v = Math.min(c.vidaMax - c.vida, Math.round(x.m.valor(x.atq, e.fraction) * (e.fatigue !== false ? x.fuerza : 1) * c.vidaMax / mitad(c))); c.vida += v; x.ev.efectos.push({ c, tipo: 'cura', valor: v }); } },

  // Estados: ponerlos y quitarlos
  apply_status: { params: ['status', 'duration'], pide: ['status'], ia: 4, usa: (x, e, c) => x.m.estados.tiene(c, e.status) ? 0 : .4,
    aplica(x, e, c) {
      if (c !== x.atq && x.m.hab.inmune(c, e.status) || !x.m.estados.pon(c, e.status, x.atq, e.duration)) return; c.estados[e.status].rondas += x.m.hab.dura(x.atq, e.status);
      if (x.golpe) (x.golpe.estados ??= []).push(e.status); else x.ev.efectos.push({ c, tipo: 'estado', estado: e.status });
      if (c !== x.atq) x.m.reacciona(c, 'on_status', { estado: e.status, campo: x.campo }, x.ev);
    } },
  remove_status: { params: ['status'], aplica(x, e, c) { if (x.m.estados.quita(c, e.status === 'all' ? null : [].concat(e.status))) x.ev.efectos.push({ c, tipo: 'limpia' }); } },

  // Estadísticas, precisión y evasión: por etapas (stages, de -6 a 6) o por una parte de su valor de base (fraction, con tope limit)
  modify_stat: { params: ['stat', 'stages', 'fraction', 'limit'], pide: ['stat'], ia: 0, usa: () => .3,
    aplica(x, e, c) {
      const k = CAMPO[e.stat], menos = (e.stages ?? e.fraction) < 0; if (!k || menos && (x.m.firme(c) || c !== x.atq && x.m.hab.tiene(c, 'stat_drop_immunity'))) return;
      if (e.stages) { const d = sumaEtapa(c, k, x.m.niveles(c, e.stages)); x.ev.efectos.push({ c, tipo: 'etapa', stat: e.stat, valor: d }); if (d < 0) x.m.reacciona(c, 'on_drop', { campo: x.campo }, x.ev); return; }
      const b = c.base[k], q = Math.abs(e.fraction); c[k] = e.fraction < 0 ? Math.max(b * (e.limit ?? .5), c[k] - b * q) : Math.min(b * (e.limit ?? 2), c[k] + b * q);
    } },

  // Defensas
  shield: { params: ['fraction'], pide: ['fraction'], ia: 2, usa: (x, e, c) => c.muro ? 0 : .35,
    aplica(x, e, c) { x.ev.muro = true; c.muro = Math.round(x.m.valor(x.atq, e.fraction) * c.vidaMax * (x.aliados.length > 1 ? x.m.C.multArea : 1) / mitad(c)); c.muroRondas = x.m.C.muroRondas + x.m.hab.suma(x.atq, 'shield_rounds', 'add', { campo: x.campo }); } },
  // Esquiva el próximo golpe. whole_round: para todo lo que le llegue esta ronda y se acaba con ella; fades: si se repite seguido, la probabilidad de que salga se multiplica por esto cada vez;
  // contact_fraction y stat + stages: vida o característica que pierde quien le pegue de cerca
  dodge: { params: ['whole_round', 'fades', 'contact_fraction', 'stat', 'stages'], ia: 0, usa: (x, e, c) => e.fades && c.seguidas > 0 && c.ultimo ? .1 : .3,
    aplica(x, e, c) { if (e.fades && x.atq.seguidas > 0 && x.m.rnd() >= e.fades ** x.atq.seguidas) { x.ev.efectos.push({ c, tipo: 'falla' }); return; } c.esquiva = e.whole_round ? { toda: 1, contact_fraction: e.contact_fraction, stat: e.stat, stages: e.stages } : true; } },
  counter: { params: ['power'], pide: ['power'], aplica(x, e, c) { c.contra = x.id; } },

  // PP: devolver usos a los movimientos, o quitárselos al último que ha usado el rival (se llaman "charge" porque así los escriben los paquetes)
  gain_charge: { params: ['amount'], pide: ['amount'], ia: 3, usa: (x, e, c) => x.m.PP ? 0 : c.carga < 3 ? .35 : 0, aplica(x, e, c) { if (x.m.PP) { const n = x.m.daPP(c, e.amount); if (n) x.ev.efectos.push({ c, tipo: 'pp', valor: n }); return; } c.carga = Math.min(x.m.C.cargaMax, c.carga + e.amount); x.ev.efectos.push({ c, tipo: 'carga', valor: e.amount }); } },
  steal_charge: { params: ['amount'], aplica(x, e, c) { if (x.m.PP) { const n = x.m.quitaPP(c, e.amount ?? 1); if (n) x.ev.efectos.push({ c, tipo: 'pp', valor: -n }); return; } const n = Math.min(c.carga, e.amount ?? 1); if (n > 0) { c.carga -= n; x.atq.carga = Math.min(x.m.C.cargaMax, x.atq.carga + n); } } },

  // Campo de batalla: afecta a los dos bandos
  set_field: { params: ['field', 'duration'], pide: ['field'], global: true, ia: 1, usa: (x, e) => x.campo[e.field] ? 0 : .5, aplica(x, e) { x.m.estados.ponCampo(x.campo, e.field, x.atq, e.duration, x.m.hab.suma(x.atq, 'field_rounds', 'add', { field: e.field })); x.m.avisa(x.m.hab.activos(x.atq, 'field_rounds', { field: e.field })); (x.ev.campo ??= []).push(e.field); } },
  clear_field: { params: ['field'], global: true, aplica(x, e) { for (const k of e.field ? [e.field] : Object.keys(x.campo)) x.campo[k] = 0; } },

  // Según el daño hecho
  drain: { params: ['fraction'], pide: ['fraction'], aplica(x, e, c) { if (!x.hecho || c.vida <= 0) return; const v = Math.min(c.vidaMax - c.vida, Math.round(x.hecho * e.fraction / mitad(c))); c.vida += v; x.ev.efectos.push({ c, tipo: 'cura', valor: v }); } },
  recoil: { params: ['fraction'], pide: ['fraction'], aplica(x, e, c) { if (!x.hecho || c.vida <= 1 || x.m.truco(c, 'inmortal')) return; const v = Math.min(c.vida - 1, Math.max(1, Math.round(x.hecho * e.fraction))); c.vida -= v; x.ev.efectos.push({ c, tipo: 'retroceso', valor: v }); } },

  // Sobre los movimientos del rival. disable_move bloquea el que ha elegido o el último; copy_move lo resuelve el motor
  // duration: rondas, contando esta
  disable_move: { params: ['duration'], aplica(x, e, c) { const B = x.m.basico, o = c.eleccion && c.eleccion !== B ? c.eleccion : c.ultimo; if (o && o !== B) { c.bloqueo = o; c.bloqueoRondas = e.duration ?? x.m.C.bloqueoRondas + 1; if (x.golpe) x.golpe.bloquea = o; x.m.reacciona(c, 'on_disable', { campo: x.campo }, x.ev); } } },
  copy_move: { params: [] },
  // Se retira y sale otra de su equipo, si ha acertado. El cambio lo hace quien lleva el combate (combate/battle.js)
  // passes: quien sale hereda las etapas de características que se hubiera subido o bajado
  switch_out: { params: ['passes'], global: true, aplica(x, e, c) { if (c.vida > 0 && x.acierta !== false) x.ev.relevo = e.passes ? 'pasa' : true; } },
  // Echa al rival: sale otra de su equipo, a suertes. Falla si no le queda nadie en la reserva
  force_out: { params: [], ia: 0, usa: (x, e, c) => x.m.banca(c) ? .25 : 0, aplica(x, e, c) { if (c.vida <= 0) return; if (x.m.banca(c)) (x.ev.relevos ??= []).push({ c, azar: true }); else x.ev.efectos.push({ c: x.atq, tipo: 'falla' }); } },
  // Repite el movimiento unas rondas sin poder elegir otro, y al acabar se queda con ese estado
  rampage: { params: ['rounds', 'status'], pide: ['rounds'], global: true, aplica(x, e, c) {
    if (!c.furia) { const [a, b] = [].concat(e.rounds, e.rounds); c.furia = { id: x.id, n: a - 1 + Math.floor(x.m.rnd() * (b - a + 1)) }; } else c.furia.n--;
    if (c.furia.n <= 0) { c.furia = null; if (e.status && c.vida > 0) x.m.ponEstado(c, e.status, c, x.ev); }
  } },
  // Pierde esa parte de su vida, sin llegar a caer
  hp_cost: { params: ['fraction'], pide: ['fraction'], aplica(x, e, c) { x.m.resta(c, e.fraction, x.ev); } },
  // Le quita el objeto que lleva hasta que acabe el combate
  remove_item: { params: [], aplica(x, e, c) { if (!c.objeto) return; c.sinObjeto = c.objeto; c.objeto = null; x.ev.efectos.push({ c, tipo: 'sinObjeto', objeto: c.sinObjeto }); } },
  // Trampas en el lado rival: quien salga a combatir pierde esa parte de su vida, según lo que le haga "type". clear_traps quita las de su lado, o las de los dos (both)
  set_trap: { params: ['trap', 'fraction', 'type'], pide: ['trap', 'fraction'], global: true, ia: 1, usa: x => x.atq.trampero ? 0 : .35, aplica(x, e, c) { c.trampero = true; if (x.trampas) x.trampas[1][e.trap] = { fraction: e.fraction, type: e.type }; x.ev.efectos.push({ c, tipo: 'trampa', nombre: e.trap }); } },
  clear_traps: { params: ['both'], global: true, aplica(x, e, c) { let n = 0; for (const T of (x.trampas ?? []).slice(0, e.both ? 2 : 1)) for (const k of Object.keys(T)) { delete T[k]; n++; } if (n) x.ev.efectos.push({ c, tipo: 'limpia' }); } },
  change_form: { params: ['form'], pide: ['form'], aplica(x, e, c) { if (x.m.cambiarForma(c, e.form)) x.ev.efectos.push({ c, tipo: 'forma', forma: c.id }); } }
};
// Una clase de efecto nueva se registra aquí; los paquetes la usan por su nombre
export const registraEfecto = (nombre, def) => { EFECTOS[nombre] = { params: [], ...def }; };
// De dónde sale la potencia variable: "terms": [{ "source": "hp_missing", "factor": 26 }]
export const FUENTES = { defense: x => x.atq.def, speed: x => x.atq.vel, charge: x => x.carga, hp_missing: x => 1 - x.atq.vida / x.atq.vidaMax, target_hp: x => x.def.vida / x.def.vidaMax, streak: x => x.atq.racha, hits_taken: x => x.atq.recibidos ?? 0, weight_ratio: x => x.peso(x.atq) / x.peso(x.def), level: x => x.atq.nivel };

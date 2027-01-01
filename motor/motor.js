// Motor de combate. Sin DOM y sin nombres propios: criaturas, movimientos, tipos, habilidades y estados llegan en D, que sale del
// paquete de contenido activo (contenido/proyeccion.js). Un movimiento es una lista de efectos y aquí solo se interpretan.
import { capturaDe } from './captura.js';
import { cumple } from './condiciones.js';
import { CAMPO, crearEstadisticas, etapa, sumaEtapa } from './estadisticas.js';
import { crearTipos } from './tipos.js';
import { crearEstados } from './estados.js';
import { ACCIONES, crearHabilidades } from './habilidades.js';
import { EFECTOS, FUENTES } from './efectos.js';
import { crearIA } from './ia.js';
import { danoDespierto, aciertaDespierto } from './despertar.js';
import * as K from './clases.js';

const CLASES = { fisico: 'physical', especial: 'special', estado: 'status' };
export function crearMotor(D, rnd = Math.random, rasgo = null) {
  const C = D.combate, basico = D.basico;
  // Un número de los datos puede ser fijo, { rule: 'combate.x', add } (sale de combate/ajustes.json) o { value, mod }.
  // Las reliquias lo cambian: c.mods = {'combate.quemaduraTurnos': 4}. Solo afectan a quien las lleva.
  const regla = (c, ruta) => c?.mods?.[ruta] ?? ruta.split('.').reduce((o, k) => o?.[k], D);
  const valor = (c, v) => v === null || typeof v !== 'object' || Array.isArray(v) ? v : v.rule ? (v.add ? regla(c, v.rule) + v.add : regla(c, v.rule)) : +(c?.mods?.[v.mod] ?? v.value);
  const { mult, tipoDe } = crearTipos(D), { tirarGenes, factorGenes, calcula } = crearEstadisticas(D, rnd), estados = crearEstados(D, valor, rnd, rasgo), mejor = c => { const b = D.criaturas[c.id], v = s => b[s] * D.genes.equivale[s] * factorGenes(s, b[s], c.ivs, c.naturaleza); return [['ataque', 'atk'], ['defensa', 'def'], ['ataqueEsp', 'ate'], ['defensaEsp', 'dfe'], ['velocidad', 'vel']].map(([s, k]) => [k, v(s)]).reduce((m, x) => x[1] > m[1] ? x : m)[0]; }, hab = crearHabilidades(D, rnd, mejor);
  // Objetos equipados que se activan mientras se resuelve algo: quien lo resuelve los recoge con sale()
  let activados = []; hab.escucha((c, objeto) => activados.push({ c, tipo: 'objeto', objeto })); const sale = () => { const L = activados; activados = []; return L; };

  // Mejoras del entrenador que se notan mientras se resuelve algo: los efectos con "fuente". Solo se apuntan dentro de recoge(), así que ni las previsiones ni la IA cuentan.
  // fuerte: ha cambiado lo que pasa (un crítico, un golpe que iba a fallar); si no, solo suma, como un tanto por ciento de daño
  let avisos = null; const avisa = (L, fuerte = true) => { if (avisos) for (const e of L) if (e.fuente) avisos.set(e.fuente, fuerte || !!avisos.get(e.fuente)); };
  hab.anota((e, fuerte) => avisa([e], fuerte));
  // Resuelve f y deja en lo que devuelve "mejoras": [{ fuente, fuerte }], si ha habido. vale: si cuentan
  const recoge = (f, vale = () => true) => { const fuera = avisos; avisos = new Map(); try { const r = f(); if (r && avisos.size && vale(r)) r.mejoras = [...avisos].map(([fuente, fuerte]) => ({ fuente, fuerte })); return r; } finally { avisos = fuera; } };

  // ---------- criaturas
  const LIMPIO = () => ({ fijo: null, seguidas: 0, aguantado: false, esquiva: false, muro: 0, muroRondas: 0, apoyos: 0, racha: 0, contra: false, espera: 0, retardado: null, ultimo: null, bloqueo: null, bloqueoRondas: 0, turnos: 0, recibidos: 0, clase: null, furia: null, deseo: null, trampero: false });
  // PP: usos de cada movimiento. Lo gastado dura de un combate a otro hasta descansar (descansa). Con C.usaPP a falso vale el sistema antiguo de carga, que solo usan las pruebas de compatibilidad
  const PP = C.usaPP !== false, ppDe = (ids, quedan) => Object.fromEntries(ids.filter(a => D.ataques[a]?.pp).map(a => [a, Math.min(D.ataques[a].pp, quedan?.[a] ?? D.ataques[a].pp)]));
  const ppQuedan = (c, a) => D.ataques[a].pp ? c.pp?.[a] ?? D.ataques[a].pp : Infinity;
  const descansa = c => { delete c.guardados; c.pp = ppDe(c.ataques); return c; };
  // Suma n PP a cada movimiento, sin pasar de su máximo. Devuelve cuánto ha subido el que más
  const daPP = (c, n) => { let mas = 0; c.pp ??= {}; for (const a of c.ataques) if (D.ataques[a]?.pp) { const v = Math.min(D.ataques[a].pp, ppQuedan(c, a) + n); mas = Math.max(mas, v - ppQuedan(c, a)); c.pp[a] = v; } return mas; };
  // Quita n PP a un movimiento (el último que ha usado, o el que le quede con más). Devuelve cuántos
  const quitaPP = (c, n) => { const a = c.ultimo && c.ataques.includes(c.ultimo) && D.ataques[c.ultimo].pp ? c.ultimo : c.ataques.filter(q => D.ataques[q]?.pp).sort((p, q) => ppQuedan(c, q) - ppQuedan(c, p))[0]; if (!a) return 0; const v = Math.min(n, ppQuedan(c, a)); (c.pp ??= {})[a] = ppQuedan(c, a) - v; return v; };
  const cifras = (id, nivel, x) => calcula(id, nivel, { ...x, multVelocidad: hab.multiplica(1, { habilidad: x.habilidad }, 'speed', {}) });
  // Sin extra.ivs ni extra.naturaleza, la criatura es neutra. Para una nueva: crear(id, nivel, {...extra, ...tirarGenes()}).
  const crear = (id, nivel = 1, extra = {}) => {
    const b = D.criaturas[id], ivs = extra.ivs ?? null, naturaleza = extra.naturaleza ?? null, habilidad = extra.habilidad ?? null, ataques = extra.ataques ?? b.ataques;
    const { vidaMax, ...n } = cifras(id, nivel, { ...extra, habilidad });
    return { id, nivel, tipos: b.tipos, tipoGolpe: b.tipoGolpe, evoluciona: !!b.evoluciones?.length, ivs, naturaleza, habilidad, objeto: extra.objeto ?? null, gastado: {}, multVida: extra.multVida ?? 1, multAtaque: extra.multAtaque ?? 1, vidaMax, vida: vidaMax, ...n, defBase: n.def, base: { ...n }, etapas: {}, estados: {},
      ataques, pp: ppDe(ataques, extra.pp), carga: PP ? C.cargaFija : extra.mods?.['combate.cargaInicial'] ?? C.cargaInicial, mods: extra.mods ?? {}, ...LIMPIO(), jefe: !!extra.jefe, entrenador: !!extra.entrenador, elite: !!extra.elite };
  };
  // Los usos de habilidades y objetos (uses) valen por combate: se recuperan al empezar uno nuevo, no al relevarse
  const recarga = c => { c.gastado = {}; c.etapas = {}; return devuelve(c); };
  // Un objeto quitado por un movimiento vuelve a su dueña al acabar el combate
  const devuelve = c => { if (c.sinObjeto) { c.objeto ??= c.sinObjeto; delete c.sinObjeto; } return c; };
  // Lo que va a hacer esta ronda: su movimiento y de qué clase es (physical, special, status; done si ya ha actuado)
  const elige = (c, a) => { c.eleccion = a; c.clase = a ? CLASES[D.ataques[a]?.categoria] ?? null : null; };
  // Al empezar cada combate o entrar al campo: se limpian estados, etapas y usos; se conserva la vida.
  const entrar = c => { const etapas = K.tiene(c, 'keep_stages') && c.etapas; if (c.formaBase) cambiarForma(c, c.formaBase); const da = hab.suma(c, 'enter_battle', 'charge'); Object.assign(c, LIMPIO(), c.base, { etapas: {}, estados: {}, pp: ppDe(c.ataques, c.pp), carga: PP ? C.cargaFija : Math.min(C.cargaMax, regla(c, 'combate.cargaInicial') + da) }); if (etapas) c.etapas = etapas; if (PP && da) daPP(c, da); return c; };
  // Pasa a otra forma de su especie y conserva la proporción de vida. Dura hasta el siguiente combate
  function cambiarForma(c, forma) {
    const b = D.criaturas[c.id], id = D.criaturas[forma] ? forma : `${b.formaDe ?? c.id}:${forma}`, q = D.criaturas[id]; if (!q || id === c.id || (q.formaDe ?? id) !== (b.formaDe ?? c.id)) return false;
    const k = c.vida / c.vidaMax, { vidaMax, ...n } = cifras(id, c.nivel, c); c.formaBase = id === (c.formaBase ?? c.id) ? null : c.formaBase ?? c.id;
    Object.assign(c, n, { id, tipos: q.tipos, tipoGolpe: q.tipoGolpe, evoluciona: !!q.evoluciones?.length, base: n, defBase: n.def, vidaMax, vida: c.vida > 0 ? Math.max(1, Math.round(k * vidaMax)) : 0 }); return true;
  }

  // ---------- coste y uso
  const coste = a => PP ? 0 : D.ataques[a].coste === 'todo' ? D.ataques[a].costeMin : D.ataques[a].coste;
  // furia: el movimiento que repite sin poder elegir otro, mientras le queden PP
  const atado = (c, a) => !!c.furia && c.furia.id !== a && c.ataques.includes(c.furia.id) && ppQuedan(c, c.furia.id) > 0, vetado = (c, a) => estados.activos(c).some(s => estados.def(s).blocks_category === CLASES[D.ataques[a].categoria]);
  const puede = (c, a) => !atado(c, a) && !vetado(c, a) && (PP || c.carga >= coste(a)) && !(c.bloqueoRondas > 0 && c.bloqueo === a) && !(a !== basico && ppQuedan(c, a) <= 0) && (a === basico || !(c.fijo && c.fijo !== a && hab.tiene(c, 'lock_move')) && !hab.prohibe(c, D.ataques[a].categoria));
  const legales = c => c.ataques.filter(a => puede(c, a));
  const pega = (e, x) => cumple(e.conditions, x) && (e.chance === null || e.chance === undefined || e.chance >= 1 || rnd() < e.chance);

  // ---------- daño
  // Lo que dan las mejoras de entrenador a quien las lleva (roguelike/entrenador.json), en tanto por uno
  // y los dones de su linaje (criaturas/linaje.json), que son de cada criatura y van en %
  const de = (c, efecto) => (c.mods?.['entrenador.' + efecto] || 0) + (c.linaje?.[efecto] || 0) / 100;
  // Trucos encendidos (roguelike/trucos.js). Solo los llevan las criaturas del jugador
  const truco = (c, id) => !!c?.mods?.['truco.' + id];
  // Cuánto le hace un tipo a quien lo recibe. ignores_immunity: le da igual que sea inmune
  const contra = (atq, tipo, def) => mult(tipo, K.tiposQueCuentan(atq, tipo, def.tipos, mult));
  const eficaciaDe = (atq, e, tipo, def) => contra(atq, tipo, def) || (e?.ignores_immunity ? 1 : 0);
  // Cómo se aprovecha del campo un golpe: "type", el campo favorece a su tipo; "move", el movimiento mejora con él
  const conCampo = (atq, e, tipo, x) => {
    const L = []; if (estados.multCampo(x.campo, tipo) > 1) L.push('type');
    if (e && (e.multipliers?.some(q => q.when?.field && valor(atq, q.multiply) > 1 && cumple(q.when, x)) || ['sure_when', 'instant_when', 'priority_when'].some(k => e[k]?.field && cumple(e[k], x)))) L.push('move'); return L;
  };
  const absorbe = a => a.efectos?.some(e => e.effect === 'drain');
  // e: efecto "damage" que se calcula; si falta, el primero del movimiento
  function dano(atq, def, id, campo, { reflejo = false, carga = atq.carga, azar = true, pot = null, area = 1, e = null, critico = false } = {}) {
    const a = D.ataques[id]; e ??= a.dano;
    if (e?.ignores_ability) def = { ...def, habilidad: null };
    const tipo = tipoDe(atq, a), m = eficaciaDe(atq, e, tipo, def), mov = { id, tipo, categoria: a.categoria, eficacia: m, alcance: a.alcance, absorbe: absorbe(a), campo: conCampo(atq, e, tipo, { self: atq, target: def, campo }) };
    const x = { self: atq, target: def, campo, mov }, f = { atq, def, carga, peso: c => D.criaturas[c.id]?.peso || 1 };
    if (e?.needs && !cumple(e.needs, x)) return 0;
    let p = pot ?? (e ? e.power ?? a.potencia ?? 0 : 0);
    if (pot === null) for (const t of e?.terms ?? []) p += valor(atq, t.factor) * Math.min(FUENTES[t.source](f), t.max ?? Infinity);
    for (const q of e?.multipliers ?? []) if (cumple(q.when, x)) p *= valor(atq, q.multiply);
    if (!p && !e?.fixed) return 0;
    const v = azar ? 1 - C.varianza + 2 * C.varianza * rnd() : 1;
    if (!m) return 0; // inmune
    if (!e?.ignores_immunity && hab.inmuneTipo(def, tipo, { target: atq, campo, mov })) return 0;
    if (e?.fixed) return e.fixed; // siempre la misma vida, sin contar nada más
    p *= C.escalaPotencia ?? 1; // un catálogo puede escribir sus potencias en otra escala
    p = hab.multiplica(p, atq, 'damage_dealt', { target: def, campo, mov }, atq.tipos.includes(tipo), azar);
    p *= K.multPrimero(atq); if (atq.abre) avisa(K.reglas(atq, 'first_attack'), false);
    p *= C.multDano ?? 1; // ajusta de una vez lo que duran los combates
    if (atq.tipos.includes(tipo)) p *= (C.multPropio ?? 1) * (1 + de(atq, 'propio')); // un ataque del tipo de quien lo usa pega más
    if (m > 1) p *= 1 + de(atq, 'eficaz'); p *= 1 - de(def, 'aguante'); if (critico) p *= (C.criticoMult ?? 1) * (1 + de(atq, 'critico_dano'));
    if (atq.mods) p *= 1 + (atq.mods['lazo.' + tipo] || 0) + (atq.mods['lazo.*'] || 0); // lo que suma el equipo entero (roguelike/lances.js)
    p *= danoDespierto(atq, tipo); // objetos clave (despertar.js)
    p = hab.multiplica(p, def, 'damage_taken', { target: atq, campo, mov }, false, azar);
    // Con qué característica pega y contra cuál: lo normal es la de su clase, pero un golpe puede usar otra, o la del rival
    const esp = a.categoria === 'especial', de1 = e?.attack_from, q = de1 === 'target' ? def : atq, B = esp && e?.defend_with !== 'defense' ? 'dfe' : 'def';
    const A = de1 === 'defense' ? 'def' : de1 === 'best' ? atq.ate * etapa(atq, 'ate') > atq.atk * etapa(atq, 'atk') ? 'ate' : 'atk' : esp ? 'ate' : 'atk';
    return Math.max(1, Math.round(p * (q[A] * (critico ? Math.max(1, etapa(q, A)) : etapa(q, A)) * hab.stat(q, A, { target: q === atq ? def : atq, campo, mov })) / (def[B] * (critico ? Math.min(1, etapa(def, B)) : etapa(def, B)) * hab.stat(def, B, { target: atq, campo, mov })) * m * (reflejo ? 1 + regla(atq, 'combate.reflejoBonus') : 1) * estados.mult(atq, 'damage_dealt') * estados.mult(def, 'damage_taken') * estados.mult(atq, esp ? 'special_dealt' : 'physical_dealt') * estados.mult(def, esp ? 'special_taken' : 'physical_taken') * estados.multCampo(campo, tipo) * area * v));
  }
  // ¿Es crítico este golpe? Probabilidad base más lo que dé el entrenador. Un crítico no cuenta el ataque bajado de quien pega ni la defensa subida de quien recibe
  const esCritico = atq => { const p = K.criticoMinimo(atq, (C.criticoProb || 0) + de(atq, 'critico') + hab.suma(atq, 'crit_chance', 'add')); return p > 0 && rnd() < p; };
  const salvada = (def, atq) => { const h = hab.dispara(def, 'survive_ko', { target: atq }); if (h) avisa([h]); return h; };
  // Un impacto sobre def: esquiva, muro, vida y carga. Devuelve {dano, absorbido, fallo}.
  function impacto(atq, def, d, e, daCarga = true, info) {
    const out = { dano: 0, absorbido: 0, fallo: false };
    if (truco(def, 'inmortal')) { out.inmortal = true; return out; }
    if (truco(atq, 'dano') && def.vida > 0) { out.dano = def.vida; def.vida = def.muro = 0; return out; } // ni inmunidades, ni muro, ni aguante
    if (!d || def.vida <= 0) return out;
    if (def.esquiva && !e?.pierce_dodge && !truco(atq, 'acierto')) {
      if (!def.esquiva.toda) def.esquiva = false; // la que dura toda la ronda se va en finRonda
      if (atq.jefe) d = Math.round(d * C.apagonContraJefe); else { out.fallo = true; return out; }
    }
    d = rasgo?.dano?.(atq, def, d, info) ?? d;
    if (!e?.pierce_shield) { out.absorbido = Math.min(def.muro, d); def.muro -= out.absorbido; d -= out.absorbido; }
    if (d >= def.vida && def.vida > 1 && !def.aguantado && (salvada(def, atq) || def.linaje?.aguanta && def.vida > def.vidaMax / 2 && !def.gastado?.brasa && ((def.gastado ??= {}).brasa = 1))) { d = def.vida - 1; def.aguantado = out.aguanta = true; }
    if (d >= def.vida && d > 0 && rasgo?.salva?.(atq, def)) { d = def.vida - 1; out.aguanta = true; }
    out.dano = Math.min(def.vida, d); def.vida -= out.dano; if (out.dano) { (def.gastado ??= {}).tocado = 1; def.recibidos++; }
    if (daCarga && !PP) def.carga = Math.min(C.cargaMax, def.carga + C.cargaAlRecibirGolpe);
    return out;
  }
  // La precisión solo se tira si el movimiento la trae: null es que nunca falla
  const punteria = (atq, def, a) => a.precision * etapa(atq, 'precision') * estados.mult(atq, 'accuracy') * hab.stat(atq, 'precision', { target: def }) / (etapa(def, 'evasion') * estados.mult(def, 'evasion') * hab.stat(def, 'evasion', { target: atq }));
  function acierta(atq, def, a, campo) {
    if (truco(atq, 'acierto')) return true; const tira = a.precision !== null && a.precision !== undefined;
    if (K.tiene(atq, 'never_miss')) { if (tira && punteria(atq, def, a) < 100) avisa(K.reglas(atq, 'never_miss')); return true; }
    if (aciertaDespierto(atq, tipoDe(atq, a)) || a.dano?.sure_when && cumple(a.dano.sure_when, { self: atq, target: def, campo }) || !tira) return true;
    const t = rnd() * 100, p = punteria(atq, def, a); if (t >= p) return false;
    // Lo que da puntería se nota cuando sin ello el golpe habría fallado
    const L = hab.activos(atq, 'stat', { target: def }).filter(e => e.stat === 'accuracy' && e.fuente); if (L.length && t >= p / L.reduce((m, e) => m * e.multiply, 1)) avisa(L); return true;
  }
  const veces = (h, c) => { if (!Array.isArray(h)) return h ?? 1; const L = hab.activos(c, 'max_hits'), a = L.length ? Math.min(h[1], Math.max(h[0], ...L.map(e => e.at_least ?? h[1]))) : h[0]; return a + Math.floor(rnd() * (h[1] - a + 1)); };

  // Un movimiento contra un objetivo: daño, respuesta y efectos de fase "hit"
  const golpear = (...x) => recoge(() => golpea(...x), g => !g.fallo && !g.inmune);
  function golpea(atq, def, id, campo, op) {
    const a = D.ataques[id], ev = { c: def, dano: 0, absorbido: 0, fallo: false }, x = { self: atq, target: def, campo };
    if (def !== atq && hab.libraMovimiento(def, id, { target: atq, campo })) { ev.inmune = true; return ev; }
    if (a.dano?.needs && !cumple(a.dano.needs, x) || !a.danos.length && def.esquiva?.toda && def !== atq || !acierta(atq, def, a, campo)) { ev.fallo = true; return ev; }
    for (const e of a.danos) {
      if (e !== a.danos[0] && !pega(e, x)) continue;
      const n = veces(e.hits, atq); if (n > 1) ev.toques = n;
      for (let i = 0; i < n; i++) {
        const critico = e.always_crit || esCritico(atq), r = impacto(atq, def, dano(atq, def, id, campo, { ...op, e, critico }), e, i === 0 && e === a.danos[0], { critico, eficaz: eficaciaDe(atq, e, tipoDe(atq, a), def) > 1, evento: op.ev });
        if (critico && r.dano + r.absorbido > 0) { ev.critico = true; if (!e.always_crit) { avisa(hab.activos(atq, 'crit_chance')); avisa(K.reglas(atq, 'min_crit')); } }
        ev.dano += r.dano; ev.absorbido += r.absorbido; ev.fallo ||= r.fallo; if (r.inmortal) ev.inmune = true;
        if (r.aguanta) { ev.aguanta = true; break; }
      }
    }
    // Quien se protege puede devolverle algo a quien le ha pegado de cerca
    if (ev.fallo && def.esquiva?.toda && a.categoria === 'fisico') { const p = def.esquiva, e = op.ev ?? { efectos: [] }; if (p.contact_fraction) resta(atq, p.contact_fraction, e); if (p.stat && !firme(atq) && !hab.tiene(atq, 'stat_drop_immunity')) baja(atq, CAMPO[p.stat], p.stages ?? -1, p.stat, e); }
    // Un tipo inmune no recibe daño ni efectos.
    const tipo = tipoDe(atq, a), eficacia = eficaciaDe(atq, a.dano, tipo, def), mov = { id, tipo, categoria: a.categoria, eficacia, alcance: a.alcance, absorbe: absorbe(a) }, y = { target: atq, campo, mov };
    if (K.tiene(atq, 'pierce_immunity')) { ev.eficacia = eficacia; if (eficacia && !mult(tipo, def.tipos) && ev.dano + ev.absorbido > 0) avisa(K.reglas(atq, 'pierce_immunity')); }
    if (truco(atq, 'dano') && ev.dano) ; // ya ha caído: da igual su tipo
    else if (!eficacia) ev.inmune = true;
    else if (!a.dano?.ignores_ability && !a.dano?.ignores_immunity) { const p = hab.inmuneTipo(def, tipo, y); if (p) { ev.inmune = true; if (p.heal_fraction) cura(def, p.heal_fraction, op.ev); } }
    if (a.danos.length ? !(ev.dano + ev.absorbido > 0) : ev.inmune) return ev;
    if (ev.dano > 0) { const L = estados.alGolpe(def, tipo); if (L.length) ev.despierta = L; }
    // El golpe que acierta deja su efecto aunque lo pare el muro.
    aplicaFase(a, 'hit', { atq, def, campo, id, golpe: ev, ev: op.ev ?? { efectos: [] }, aliados: op.aliados ?? [atq], blancos: [def], hecho: ev.dano });
    if (def.contra && def.vida > 0 && atq.vida > 0) { // responde solo al primer golpe de la ronda
      const con = def.contra, e = D.ataques[con].contraataca;
      def.contra = false; ev.con = con;
      ev.contra = impacto(def, atq, dano(def, atq, con, campo, { pot: valor(def, e.power) }), e).dano;
    }
    // Hace daño a quien le pega de cerca, pero no lo derrota
    const pin = a.categoria === 'fisico' && ev.dano > 0 && atq.vida > 1 && !truco(atq, 'inmortal') ? hab.suma(def, 'contact_damage', 'fraction', { target: atq, campo }) : 0;
    if (pin) { ev.espinas = Math.min(atq.vida - 1, Math.max(1, Math.round(pin * atq.vidaMax / (atq.jefe ? 2 : 1)))); atq.vida -= ev.espinas; }
    if (ev.dano > 0) {
      const e = op.ev ?? { efectos: [] }, le = (quien, c, g, z) => { const h = hab.dispara(quien, g, z); if (h && c.vida > 0 && ponEstado(c, h.status, quien, e)) avisa([h]); };
      if (a.categoria === 'fisico') le(def, atq, 'contact_status', y); if (!hab.tiene(def, 'secondary_immunity')) le(atq, def, 'hit_status', { target: def, campo, mov });
      if (def.vida > 0) { reacciona(def, 'on_hit', y, e); reacciona(def, 'low_hp', y, e); }
    }
    return ev;
  }
  // ---------- lo que hacen por su cuenta habilidades y objetos
  const cura = (c, parte, ev) => { const v = Math.min(c.vidaMax - c.vida, Math.max(1, Math.round(parte * c.vidaMax / (c.jefe ? 2 : 1)))); if (v > 0 && c.vida > 0) { c.vida += v; ev?.efectos.push({ c, tipo: 'cura', valor: v }); } };
  const resta = (c, parte, ev) => { if (truco(c, 'inmortal')) return; const v = Math.min(c.vida - 1, Math.max(1, Math.round(parte * c.vidaMax / (c.jefe ? 2 : 1)))); if (v > 0) { c.vida -= v; ev?.efectos.push({ c, tipo: 'retroceso', valor: v }); } };
  // Pone un estado desde fuera de un movimiento y deja que quien lo recibe reaccione
  function ponEstado(c, s, quien, ev, rondas) { if (c !== quien && hab.inmune(c, s) || !estados.pon(c, s, quien, rondas)) return false; ev.efectos.push({ c, tipo: 'estado', estado: s }); if (c !== quien) reacciona(c, 'on_status', { estado: s }, ev); return true; }
  // ¿No se le puede bajar nada, ni con sus propios movimientos?
  const firme = c => { const L = hab.activos(c, 'stat_drop_immunity').filter(e => e.own); avisa(L); return L.length > 0; }, niveles = (c, n) => { if (n > 0) avisa(K.reglas(c, 'raise_bonus'), false); return K.niveles(c, n); };
  const baja = (c, k, n, stat, ev) => { if (n < 0 && firme(c)) return; const d = sumaEtapa(c, k, niveles(c, n)); ev.efectos.push({ c, tipo: 'etapa', stat, valor: d }); if (d < 0) reacciona(c, 'on_drop', {}, ev); };
  // Estados que se quitaría con "cure": true, todos los malos; una lista, solo esos
  const curables = (c, e) => estados.activos(c).filter(s => !estados.def(s).beneficial && (e.cure === true || [].concat(e.cure).includes(s)));
  // ¿Hay alguien en la reserva para salir en su lugar? Lo dice quien lleva el combate (b.banca). Sin eso, los objetos de relevo no hacen nada
  let banca = null;
  // Efectos de un gancho que reacciona. omite: claves que ya ha resuelto quien llama. foes: rivales, para los que van contra ellos
  function reacciona(c, gancho, x, ev, omite = [], foes = []) {
    for (const e of hab.activos(c, gancho, x)) {
      const K = ACCIONES.filter(k => e[k] !== undefined && !omite.includes(k)); if (!K.length || c.vida <= 0) continue;
      // Algo que no serviría de nada no se gasta: curarse con toda la vida o limpiarse sin estados
      if (e.uses && K.every(k => k === 'heal_fraction' ? c.vida >= c.vidaMax : k === 'heal' ? c.vida >= c.vidaMax : k === 'cure' ? !curables(c, e).length : k === 'unlock' ? !c.bloqueo : k === 'switch' ? !banca?.(e.switch === 'foe' ? x.target : c) : false)) continue;
      if (e.switch && !banca?.(e.switch === 'foe' ? x.target : c)) continue;
      if (!hab.suerte(e)) continue; hab.usa(c, e); const antes = ev.efectos.length, a = e.target === 'foes' ? foes.filter(q => q && q.vida > 0) : [c];
      if (e.cure) { const L = curables(c, e); if (estados.quita(c, L)) ev.efectos.push({ c, tipo: 'limpia' }); }
      if (e.unlock) { c.bloqueo = null; c.bloqueoRondas = 0; }
      if (e.heal) { const v = Math.min(c.vidaMax - c.vida, e.heal); if (v > 0) { c.vida += v; ev.efectos.push({ c, tipo: 'cura', valor: v }); } }
      if (e.switch) (ev.relevos ??= []).push({ c: e.switch === 'foe' ? x.target : c, azar: e.switch === 'foe' });
      if (e.field) { estados.ponCampo(x.campo, e.field, c, undefined, hab.suma(c, 'field_rounds', 'add', { field: e.field })); avisa(hab.activos(c, 'field_rounds', { field: e.field })); (ev.campo ??= []).push(e.field); }
      if (e.restore) { for (const k in c.etapas) if (c.etapas[k] < 0) c.etapas[k] = 0; ev.efectos.push({ c, tipo: 'limpia' }); }
      for (const q of a) {
        if (e.heal_fraction && !omite.includes('heal_fraction')) cura(q, e.heal_fraction, ev); if (e.hp_fraction) resta(q, e.hp_fraction, ev);
        if (e.stages && !(q !== c && e.stages < 0 && hab.tiene(q, 'stat_drop_immunity'))) for (const s of [].concat(e.stat)) baja(q, CAMPO[s], e.stages, s, ev);
        if (e.status) ponEstado(q, e.status, c, ev);
        if (e.charge && !omite.includes('charge')) { if (PP) { const n = daPP(q, e.charge); if (n) ev.efectos.push({ c: q, tipo: 'pp', valor: n }); } else { const n = Math.min(C.cargaMax - q.carga, e.charge); if (n > 0) { q.carga += n; ev.efectos.push({ c: q, tipo: 'carga', valor: n }); } } }
      }
      if (ev.efectos.length > antes) avisa([e]);
    }
  }
  // Al salir al campo: lo que hacen sus pasivas sobre rivales y campo. Devuelve { efectos, campo? }. La carga ya la da entrar()
  function llegada(c, foes, campo) { const ev = { efectos: [] }; reacciona(c, 'enter_battle', { campo }, ev, ['charge'], foes); ev.efectos.push(...sale()); return ev; }
  const M = { C, basico, PP, daPP, quitaPP, valor, estados, hab, cambiarForma, reacciona, truco, rnd, resta, ponEstado, firme, niveles, avisa, banca: c => !banca || banca(c) }, clases = K.crearClases(M);
  // Ejecuta los efectos de una fase, en el orden de los datos
  function aplicaFase(a, fase, x) {
    x.m = M; const solo = fase === 'hit' && a.danos.length && x.def && hab.tiene(x.def, 'secondary_immunity');
    for (const e of a.fases[fase]) {
      const d = EFECTOS[e.effect]; if (!d?.aplica || !pega({ conditions: e.conditions, chance: K.probabilidad(x.atq, e) }, { self: x.atq, target: x.def, campo: x.campo })) continue;
      if (solo && e.target === 'target') continue;
      if (d.global) { d.aplica(x, e, x.atq); continue; }
      d.antes?.(x, e);
      const quien = e.target === 'self' ? [x.atq] : e.target === 'all_allies' ? x.aliados : e.target === 'other_ally' ? x.aliados.filter(c => c !== x.atq) : x.golpe ? [x.def] : x.blancos;
      const cuenta = () => x.ev.efectos.length + (x.golpe?.estados?.length ?? 0), antes = cuenta(); for (const c of quien) d.aplica(x, e, c);
      if (cuenta() > antes && K.probabilidad(x.atq, e) !== e.chance) avisa(K.masProbable(x.atq, e));
    }
  }

  // Un ataque a un solo rival que da también al otro (clases de entrenador). Solo hace daño: no lleva sus demás efectos
  function salpica(atq, blanco, g, id, campo, op) {
    const parte = K.suma(atq, 'splash', 'fraction'), a = D.ataques[id]; if (!parte || !a.danos.length || a.alcance === 'area' || g.fallo || g.inmune) return [];
    return (op.rivales ?? []).filter(q => q && q !== blanco && q.vida > 0).flatMap(q => {
      const r = impacto(atq, q, dano(atq, q, id, campo, { carga: op.carga, area: parte }) * (g.toques ?? 1), a.dano, false); if (!(r.dano + r.absorbido > 0) && !r.fallo) return [];
      if (r.dano > 0 && q.vida > 0) { const tipo = tipoDe(atq, a), y = { target: atq, campo, mov: { id, tipo, categoria: a.categoria, eficacia: eficaciaDe(atq, a.dano, tipo, q) } }; for (const h of ['on_hit', 'low_hp']) reacciona(q, h, y, op.ev); }
      return [{ c: q, dano: r.dano, absorbido: r.absorbido, fallo: r.fallo, salpica: true, ...(r.aguanta ? { aguanta: true } : {}) }].map(g => recoge(() => { avisa(K.reglas(atq, 'splash'), false); return g; }));
    });
  }

  // op.rivales y op.aliados: criaturas en el campo de cada bando (huecos vacíos = null). def es el objetivo elegido.
  // Devuelve {quien, c, ataque, copiado?, golpes: [{c, dano, absorbido, fallo, inmune?, estados?, bloquea?, contra?}], efectos, muro?, campo?}.
  function actuar(atq, def, id, campo, op = {}) {
    if (atq.vida <= 0) return null; atq.clase = 'done';
    const vivas = L => (L ?? []).filter(c => c && c.vida > 0);
    const rivales = vivas(op.rivales ?? [def]), aliados = vivas(op.aliados ?? [atq]);
    if (!def || def.vida <= 0) def = rivales[0];
    // Provocar: los ataques a un solo objetivo van a quien provoca.
    def = rivales.find(provoca) ?? def;
    if (!puede(atq, id)) id = basico;
    const pedido = id, carga = atq.carga;
    let a = D.ataques[id];
    if (!def && a.categoria !== 'estado') return null; // ya no queda a quién pegar: no gasta carga
    // Estados que pueden dejar sin turno
    const libre = [];
    for (const s of estados.activos(atq)) { const F = atq.estados[s].fuerte, k = F?.skip ?? estados.def(s).skip_chance; if (a.dano?.thaws?.includes(s) && puede(atq, id)) { delete atq.estados[s]; libre.push({ c: atq, tipo: 'limpia', estado: s }); continue; } if (estados.def(s).cure_chance && rnd() < estados.def(s).cure_chance * (F?.cure ?? 1)) { delete atq.estados[s]; libre.push({ c: atq, tipo: 'limpia', estado: s }); continue; } if (k && rnd() < k) { if (F) avisa([F].filter(f => f.skip || f.cure !== undefined)); return { quien: atq.id, c: atq, ataque: pedido, pierde: s, golpes: [], efectos: libre }; } }
    for (const s of estados.activos(atq)) { const y = estados.def(s).self_hit; if (y && !truco(atq, 'inmortal') && rnd() < (y.chance ?? 1)) { const d = Math.max(1, Math.round((y.power ?? 8) * (atq.atk * etapa(atq, 'atk')) / (atq.def * etapa(atq, 'def')) / (atq.jefe ? 2 : 1))), v = Math.min(atq.vida - 1, d); atq.vida -= v; return { quien: atq.id, c: atq, ataque: pedido, pierde: s, golpes: [], efectos: [...libre, { c: atq, tipo: 'retroceso', valor: v }] }; } }
    if (a.pp && !truco(atq, 'pp')) atq.pp[id] = (atq.pp[id] ?? a.pp) - 1;
    if (!PP) atq.carga = a.coste === 'todo' ? valor(atq, a.conserva ?? 0) : carga - a.coste;
    let potCarga = carga;
    if (a.copia) { // usa el último movimiento del objetivo sin pagar su coste; si gasta toda la carga, vale copiaCargas
      const u = def?.ultimo;
      id = u && !D.ataques[u].copia ? u : basico; a = D.ataques[id]; potCarga = C.copiaCargas;
    }
    const ev = { quien: atq.id, c: atq, ataque: pedido, golpes: [], efectos: libre };
    atq.seguidas = atq.ultimo === id ? atq.seguidas + 1 : 0; if (pedido !== basico && hab.tiene(atq, 'lock_move')) atq.fijo ??= pedido;
    if (id !== pedido) ev.copiado = id;
    atq.racha = a.repite && atq.ultimo === id ? atq.racha + 1 : 0;
    const blancos = !def ? [] : a.alcance === 'area' ? rivales : a.alcance === 'azar' ? [rivales[Math.floor(rnd() * rivales.length)]] : a.alcance === 'uno' ? [def] : a.danos.length ? [def] : [];
    const x = { atq, def, campo, id, ev, aliados, blancos, hecho: 0, trampas: op.trampas };
    aplicaFase(a, 'use', x);
    if (a.retraso && !(a.dano.instant_when && cumple(a.dano.instant_when, { self: atq, target: def, campo })) && !hab.dispara(atq, 'skip_delay', x)) { atq.retardado = id; atq.espera = a.retraso + 1; } // cae en finRonda; se pierde si quien la lanza cae o se retira
    else if (a.danos.length || a.fases.hit.length) {
      for (const q of blancos) ev.golpes.push(golpear(atq, q, id, campo, { ...op, ev, aliados, carga: potCarga, area: blancos.length > 1 ? C.multArea : 1 }));
      x.hecho = ev.golpes.reduce((q, g) => q + g.dano, 0); x.acierta = ev.golpes.some(g => !g.fallo && !g.inmune);
      if (a.danos.length) rasgo?.finAtaque?.(atq, x.acierta);
      const otros = blancos.length === 1 ? salpica(atq, blancos[0], ev.golpes[0], id, campo, { rivales, ev, carga: potCarga }) : [], robado = x.hecho + otros.reduce((q, g) => q + g.dano, 0); ev.golpes.push(...otros);
      if (a.dano?.crash && ev.golpes.length && !x.acierta) resta(atq, a.dano.crash, ev);
      const caen = ev.golpes.filter(g => g.c.vida <= 0).length, porCaida = caen ? caen * hab.suma(atq, 'on_ko', 'charge') : 0, gana = PP ? 0 : Math.min(C.cargaMax - atq.carga, porCaida);
      if (PP && porCaida && atq.vida > 0) { const n = daPP(atq, porCaida); if (n) ev.efectos.push({ c: atq, tipo: 'pp', valor: n }); }
      if (gana > 0 && atq.vida > 0) { atq.carga += gana; ev.efectos.push({ c: atq, tipo: 'carga', valor: gana }); }
      if (caen) reacciona(atq, 'on_ko', { campo }, ev, ['charge']);
      if (x.hecho > 0 && atq.vida > 0) { const v = hab.suma(atq, 'drain', 'fraction', { target: def, campo }), k = hab.suma(atq, 'hp_cost', 'fraction', { target: def, campo }); if (v) { const n = Math.min(atq.vidaMax - atq.vida, Math.round(v * robado / (atq.jefe ? 2 : 1))); if (n > 0) { atq.vida += n; ev.efectos.push({ c: atq, tipo: 'cura', valor: n }); avisa(hab.activos(atq, 'drain', { target: def, campo }), false); } } if (k) resta(atq, k, ev); }
    }
    aplicaFase(a, 'after', x);
    atq.ultimo = id; ev.efectos.push(...sale()); clases.tras([rivales, aliados], ev);
    return ev;
  }
  // ¿Hay en el campo algún efecto de los que dejan la pantalla a oscuras?
  const aOscuras = campo => Object.keys(campo).some(k => campo[k] > 0 && estados.def(k).display?.fx === 'dark');
  const provoca = c => estados.activos(c).some(s => estados.def(s).redirects);
  // Orden de la ronda. acciones: [{c, ataque}]. Prioridad: 2 defensas, 1 golpes rápidos, 0 resto; luego velocidad; empate al azar.
  // Cambios y bola van antes que todo esto.
  const ordenar = (acciones, campo) => acciones.map(x => ({ x, p: (truco(x.c, 'primero') ? 100 : 0) + +(D.ataques[x.ataque]?.prioridad ?? 0) + (D.ataques[x.ataque]?.dano?.priority_when && cumple(D.ataques[x.ataque].dano.priority_when, { self: x.c, campo }) ? 1 : 0) + hab.activos(x.c, 'priority', { campo, mov: { id: x.ataque, categoria: D.ataques[x.ataque]?.categoria } }).reduce((s, e) => { if (!hab.suerte(e)) return s; hab.usa(x.c, e); if (e.fuente && e.chance !== undefined && x.x) (x.x.mejoras ??= []).push({ fuente: e.fuente, fuerte: true }); return s + e.add; }, 0), v: x.c.vel * (1 + de(x.c, 'velocidad')) * etapa(x.c, 'vel') * hab.stat(x.c, 'vel', { campo }) * estados.mult(x.c, 'speed'), e: rnd() }))
    .sort((m, n) => n.p - m.p || (rasgo?.alReves?.() ? m.v - n.v : n.v - m.v) || n.e - m.e).map(o => o.x);
  const libra = (c, k) => { const si = hab.libraCampo(c, k); if (si) avisa(hab.activos(c, 'field_immunity').filter(e => e.field === 'all' || [].concat(e.field).includes(k)), false); return si; };
  // Cierre de ronda. A y B: huecos de cada bando. Devuelve [{tipo: 'aplazado' | 'estado' | 'regenera' | 'finMuro' | 'finCampo', c, estado?, dano?, golpes?}].
  function finRonda(A, B, campo) {
    const evs = [], extra = [], vivas = L => L.filter(c => c && c.vida > 0);
    for (const [L, R] of [[A, B], [B, A]]) for (const c of vivas(L)) if (c.espera > 0 && --c.espera === 0) {
      const t = vivas(R);
      const id = c.retardado, blancos = D.ataques[id].alcance === 'area' ? t : [t.reduce((m, x) => x.vida < m.vida ? x : m, t[0])];
      if (t.length) evs.push({ tipo: 'aplazado', ataque: id, c, golpes: blancos.flatMap(x => { const ev = { efectos: [] }, g = golpear(c, x, id, campo, { ev, area: blancos.length > 1 ? C.multArea : 1 }), S = blancos.length > 1 ? [] : salpica(c, x, g, id, campo, { rivales: t, ev }); clases.contagia([L, R], ev); for (const q of ev.efectos) extra.push({ ...q, tipo: 'pasiva', que: q.tipo }); return [g, ...S]; }) }, ...extra.splice(0));
    }
    for (const c of vivas([...A, ...B])) {
      for (const s of D.ordenEstados) if (estados.tiene(c, s) && estados.def(s).tick && !truco(c, 'inmortal')) { const base = estados.tic(c, s), F = c.estados[s].fuerte; if (F?.tick) avisa([F], false); const d0 = rasgo?.residual?.(c, c.estados[s].marcaRasgo, base) ?? base, d = rasgo?.desgaste?.(c, d0) ?? d0, de = c.estados[s].de; c.vida = Math.max(0, c.vida - d); c.estados[s].paso++; if (d) evs.push({ tipo: 'estado', estado: s, c, dano: d }); if (de && de.vida > 0) { const v = Math.min(de.vidaMax - de.vida, d); if (v > 0) { de.vida += v; evs.push({ tipo: 'regenera', c: de, dano: v }); } } }
      for (const k of D.ordenCampo) if (campo[k] > 0 && c.vida > 0 && estados.def(k).tick && !truco(c, 'inmortal') && !estados.def(k).immune_types?.some(t => c.tipos.includes(t)) && !libra(c, k)) { const t = estados.tic(c, k), d = rasgo?.desgaste?.(c, t) ?? t; c.vida = Math.max(0, c.vida - d); if (d) evs.push({ tipo: 'estado', estado: k, c, dano: d }); }
      const parte = hab.suma(c, 'round_end', 'heal_fraction', { campo }), cura = parte && c.vida > 0 ? Math.min(c.vidaMax - c.vida, Math.round(parte * c.vidaMax)) : 0;
      if (cura > 0) { c.vida += cura; evs.push({ tipo: 'regenera', c, dano: cura }); avisa(hab.activos(c, 'round_end', { campo }).filter(e => e.heal_fraction), false); }
      if (c.vida > 0) { const ev = { efectos: [] }; reacciona(c, 'round_end', { campo }, ev, ['heal_fraction']); reacciona(c, 'low_hp', { campo }, ev); ev.efectos.push(...sale()); for (const q of ev.efectos) evs.push({ ...q, tipo: 'pasiva', que: q.tipo }); }
      if (c.deseo && --c.deseo.n <= 0) { const v = Math.min(c.vidaMax - c.vida, c.deseo.v); c.deseo = null; if (v > 0 && c.vida > 0) { c.vida += v; evs.push({ tipo: 'regenera', c, dano: v }); } }
      if (c.esquiva?.toda) c.esquiva = false; if (c.clase === 'done') c.turnos++; c.clase = null;
      c.contra = false;
      for (const s of estados.activos(c)) if (--c.estados[s].rondas <= 0) delete c.estados[s];
      if (c.bloqueoRondas > 0 && --c.bloqueoRondas === 0) c.bloqueo = null;
      if (c.muroRondas > 0 && --c.muroRondas === 0) { c.muro = 0; evs.push({ tipo: 'finMuro', c }); }
      if (!PP) c.carga = Math.min(C.cargaMax, c.carga + C.cargaPorRonda);
    }
    { const ev = { efectos: [] }; clases.contagia([A, B], ev); for (const q of ev.efectos) evs.push({ ...q, tipo: 'pasiva', que: q.tipo }); }
    for (const e of [...evs]) { const v = e.tipo === 'regenera' ? e.dano : e.que === 'cura' ? e.valor : 0, r = v && clases.reparte(A.includes(e.c) ? A : B, e.c, v); if (r) evs.push({ tipo: 'regenera', c: r.c, dano: r.valor }); }
    for (const k of Object.keys(campo)) if (campo[k] > 0 && --campo[k] === 0) evs.push({ tipo: 'finCampo', campo: k });
    return evs;
  }
  // Ronda completa. A y B: [c | null, c | null]. acciones: [{c, ataque, objetivo: hueco rival 0 | 1}]; quien cambia o lanza una bola no lleva acción.
  function ronda(A, B, acciones, campo) {
    const evs = [];
    for (const c of [...A, ...B]) if (c) c.eleccion = null;
    for (const x of acciones) elige(x.c, x.ataque);
    for (const x of ordenar(acciones, campo)) {
      const mio = A.includes(x.c) ? A : B.includes(x.c) ? B : null; // null: ya no está en el campo (capturada)
      if (!mio) continue;
      const otro = mio === A ? B : A;
      evs.push(actuar(x.c, otro[x.objetivo], x.ataque, campo, { rivales: otro, aliados: mio }));
    }
    return [...evs.filter(Boolean), ...finRonda(A, B, campo)];
  }
  const { intencion, decidir } = crearIA(D, { basico, PP, legales, mult, tipoDe, dano, estados, banca: M.banca }, rnd);
  // Porcentaje exacto que enseña cada bola: { potencia, segura }. Se puede desde el primer turno: con la vida entera es la de base de su especie.
  // Las criaturas de entrenador y el jefe nunca se capturan, ni quien ya ha caído. Una bola segura no falla con nadie a quien se pueda capturar.
  function probCaptura(c, campo, bola) {
    const K = D.captura;
    if (c.jefe || c.entrenador || c.vida <= 0) return 0;
    const q = capturaDe(D.criaturas[c.id], K);
    // c.facil: puntos de más que da el jugador (punteria() en roguelike/farol.js); no hace capturable a quien no lo es
    const mas = c.facil || 0;
    const perdida = 100 * (1 - c.vida / c.vidaMax), ayuda = estados.activos(c).some(s => estados.def(s).helps_capture) || Object.keys(campo).some(k => campo[k] > 0 && estados.def(k).helps_capture);
    const p = q.base + perdida * q.porPunto + (ayuda && q.baja > 0 ? K.bonusEstado : 0) + (q.baja > 0 ? mas : 0); if (bola?.segura && p > 0) return 100;
    return Math.min(q.tope, Math.round(p * (bola?.potencia ?? 1)));
  }

  // ---- Interfaz por huecos para el juego. b = {campo, lados: [[jugador0, jugador1], [rival0, rival1]]}; un hueco puede ser null.
  const batalla = (jug, riv) => ({ campo: estados.campo(), lados: [[...jug], [...riv]] });
  const sitio = (b, c) => { for (const lado of [0, 1]) { const hueco = b.lados[lado].indexOf(c); if (hueco >= 0) return { lado, hueco }; } return {}; };
  const plano = (b, { c, ...g }) => ({ ...sitio(b, c), ...g });
  // b.banca(c), opcional: si hay alguien en la reserva que pueda salir en lugar de c. Con ella, un objeto puede pedir relevos: ev.relevos = [{ lado, hueco, azar? }]
  const conBanca = (b, f) => { banca = b.banca ?? null; try { return f(); } finally { banca = null; } }, huecos = (b, L) => L ? { relevos: L.map(g => plano(b, g)) } : {};
  // Ataques de los rivales para la ronda, por hueco: {ataque, objetivo} o null.
  const intenciones = b => conBanca(b, () => b.lados[1].map(c => {
    if (!c || c.vida <= 0) return null;
    const { ataque, objetivo } = decidir(c, b.lados[0], b.campo) ?? {};
    return ataque ? { ataque, objetivo } : null;
  }));
  // acciones: [{lado, hueco, ataque, objetivo}]. Llamar una vez por ronda, después de cambios y bola: fija también qué anuncia cada criatura.
  const orden = (b, acciones) => {
    for (const c of b.lados.flat()) if (c) c.eleccion = null;
    const L = acciones.map(x => ({ c: b.lados[x.lado][x.hueco], ataque: x.ataque, x })).filter(o => o.c && o.c.vida > 0);
    for (const o of L) elige(o.c, o.ataque); b.abierta = false; // nadie ha atacado aún
    return ordenar(L, b.campo).map(o => o.x);
  };
  // Trampas puestas en cada lado: dañan a quien sale a combatir ahí. { nombre: { fraction, type } }
  const trampasDe = (b, lado) => (b.trampas ??= [{}, {}])[lado];
  const pisa = (b, c, ev) => { const { lado } = sitio(b, c); if (lado === undefined || hab.tiene(c, 'hazard_immunity')) return; for (const [nombre, t] of Object.entries(trampasDe(b, lado))) { if (t.type && hab.inmuneTipo(c, t.type, { campo: b.campo })) continue; const n = ev.efectos.length; resta(c, t.fraction * (t.type ? mult(t.type, c.tipos) : 1), ev); for (const e of ev.efectos.slice(n)) e.trampa = nombre; } };
  const actuarEn = (b, { lado, hueco, ataque, objetivo }) => {
    const c = b.lados[lado][hueco], otro = b.lados[1 - lado];
    if (!c) return null;
    const ataca = !!D.ataques[ataque].danos.length; c.abre = ataca && !b.abierta;
    const ev = recoge(() => conBanca(b, () => actuar(c, otro[objetivo], ataque, b.campo, { rivales: otro, aliados: b.lados[lado], trampas: [trampasDe(b, lado), trampasDe(b, 1 - lado)] }))); c.abre = false; if (ev && ataca && !ev.pierde) b.abierta = true;
    if (!ev) return ev;
    const { c: _, quien, ...r } = ev;
    return { ...r, lado, hueco, golpes: ev.golpes.map(g => plano(b, g)), efectos: ev.efectos.map(g => plano(b, g)), ...huecos(b, ev.relevos) };
  };
  // ¿La sujeta algo? Un estado con no_switch, salvo que lleve algo para soltarse
  const sujeta = c => estados.activos(c).some(s => estados.def(s).no_switch) && !hab.tiene(c, 'free_switch');
  // Un golpe aplazado da un evento por criatura alcanzada, con {de: {lado, hueco}}.
  // Las mejoras que se han notado al cerrar la ronda van en la lista, como propiedad "mejoras"
  const cerrar = b => { const L = recoge(() => (clases.finRonda(b), finRonda(b.lados[0], b.lados[1], b.campo))), R = L.flatMap(e => e.golpes
    ? e.golpes.map(g => ({ tipo: e.tipo, ataque: e.ataque, de: sitio(b, e.c), ...plano(b, g) }))
    : [e.c ? plano(b, e) : e]); if (L.mejoras) R.mejoras = L.mejoras; return R; };
  // Daño sin azar por hueco, para los botones. No cambia nada. Un movimiento que copia se prevé con el último del objetivo.
  const prever = (b, { lado, hueco, ataque, objetivo }) => {
    const c = b.lados[lado][hueco], otro = b.lados[1 - lado], viva = x => x && x.vida > 0;
    let a = D.ataques[ataque], id = ataque, op = {};
    const def = otro.find(x => viva(x) && provoca(x)) ?? (viva(otro[objetivo]) ? otro[objetivo] : otro.find(viva));
    if (!c || !def) return [];
    if (a.copia) { const u = def.ultimo; id = u && !D.ataques[u].copia ? u : basico; a = D.ataques[id]; op.carga = C.copiaCargas; }
    if (a.categoria === 'estado' || a.contraataca || !a.dano) return [];
    const blancos = a.alcance === 'area' ? otro.filter(viva) : [def], tipo = tipoDe(c, a), media = h => Array.isArray(h) ? (h[0] + h[1]) / 2 : h ?? 1;
    const quien = a.repite ? { ...c, racha: c.ultimo === id ? c.racha + 1 : 0 } : c;
    return blancos.map(x => ({ ...sitio(b, x), dano: truco(c, 'dano') ? x.vida : Math.round(media(a.dano.hits) * dano(quien, x, id, b.campo, { ...op, azar: false, critico: !!a.dano.always_crit, area: blancos.length > 1 ? C.multArea : 1 })), mult: !a.dano.ignores_ability && !a.dano.ignores_immunity && hab.inmuneTipo(x, tipo, { target: c, campo: b.campo }) ? 0 : eficaciaDe(c, a.dano, tipo, x) }));
  };
  // Una cura de fuera del motor (un objeto): lo que le llega a la pareja de c, { lado, hueco, valor }, o null
  const comparteCura = (b, c, v) => { const { lado } = sitio(b, c), r = lado === undefined ? null : clases.reparte(b.lados[lado], c, v); return r && plano(b, r); };
  // Lo que pasa al salir c al campo: sus pasivas, las trampas que pisa y las clases de entrenador
  const llega = (b, c) => recoge(() => { const { lado } = sitio(b, c), sube = K.tiene(c, 'keep_stages') && Object.values(c.etapas ?? {}).some(Boolean), ev = conBanca(b, () => llegada(c, lado === undefined ? [] : b.lados[1 - lado], b.campo)); if (sube) avisa(K.reglas(c, 'keep_stages')); pisa(b, c, ev); clases.arranca(b, lado, c, ev); clases.tras(b.lados, ev); return { ...ev, efectos: ev.efectos.map(g => plano(b, g)), ...huecos(b, ev.relevos) }; });
  return { comparteCura, batalla, recarga, devuelve, llegada: llega, intenciones, orden, actuar: actuarEn, finRonda: cerrar, prever, ordenar, decidir, sujeta, mult, tirarGenes, factorGenes, crear, entrar, cambiarForma, coste, puede, descansa, daPP, ppQuedan, legales, campo: estados.campo, dano, ronda, intencion, probCaptura, provoca, aOscuras,
    basico, valor, estados, pasivas: hab, nucleo: { actuar, finRonda, llegada } };
}

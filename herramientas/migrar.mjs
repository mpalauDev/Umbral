// Convirtió los datos antiguos (pruebas/legado) en paquetes/umbral. Se usó una vez, el 27-12-2026; se conserva como referencia.
// No lo ejecutes sobre un paquete ya editado: lo sobrescribe. Uso: node herramientas/migrar.mjs <carpeta de salida>
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { deFichas } from '../contenido/bestiario.js';
import { vacias, ARCHIVOS, escribeArchivo, VERSION_ESQUEMA } from '../contenido/esquema.js';
const sale = process.argv[2]; if (!sale) { console.error('Falta la carpeta de salida'); process.exit(1); }
const L = f => JSON.parse(readFileSync(new URL('../pruebas/legado/' + f, import.meta.url))), T = vacias(), regla = (rule, add) => add ? { rule, add } : { rule };
const ataques = L('ataques.json'), tipos = L('tipos.json'), hab = L('habilidades.json'), B = L('bestiario.json'), partida = L('partida.json').partidaDemo, equipos = L('equipos.json');

// ---------- tipos. Los colores son los que ya pintaba la interfaz
const TC = { normal: '#c8c4b0', fuego: '#ff8a3c', agua: '#58a8f8', planta: '#8cd858', electrico: '#ffd83c', hielo: '#98e4e8', lucha: '#e05a48', veneno: '#c070d8', tierra: '#dcb468', volador: '#a8b8f8', psiquico: '#ff78a0', bicho: '#b4c838', roca: '#c0a868', fantasma: '#9078d0', dragon: '#7c68ff', siniestro: '#9a8078', acero: '#b8bcd4', hada: '#f8a8d4' };
for (const [id, t] of Object.entries(tipos)) { T.types.push({ id, name: t.nombre, color: TC[id] }); for (const [d, m] of Object.entries(t.contra)) T.type_effectiveness.push({ id: `${id}.${d}`, attacking_type_id: id, defending_type_id: d, multiplier: m }); }

// ---------- estados y campo
const est = (id, name, o) => T.status_conditions.push({ id, name, ...o });
est('provoca', 'Provoca', { duration: 1, redirects: true, display: { icon: 'diana', color: '#ff8a7a', count: false, applied: '¡A por mí!', fx: 'provoca' } });
est('animo', 'Ánimo', { duration: regla('combate.animoRondas', 1), modifiers: { damage_dealt: regla('combate.multAnimo') }, display: { icon: 'sube', color: '#ffd45a', applied: 'Más daño', fx: 'animo' } });
est('debil', 'Débil', { duration: regla('combate.debilRondas', 1), modifiers: { damage_taken: regla('combate.multDebilitado') }, display: { icon: 'debil', color: '#ff9a8a', applied: 'Debilitado', fx: 'caida' } });
est('freno', 'Freno', { duration: regla('combate.frenoRondas', 1), modifiers: { speed: regla('combate.multFreno') }, display: { icon: 'lento', color: '#8ad0f8', applied: 'Más lento', fx: 'anillo' } });
est('quema', 'Quemadura', { duration: regla('combate.quemaduraTurnos'), tick: { fraction: regla('combate.quemaduraPct') }, helps_capture: true, display: { icon: 'fuego', color: '#ff8a3c', applied: 'Quemado', tick: 'llama' } });
est('veneno', 'Veneno', { duration: 3, reapply: 'ignore', tick: { fraction: regla('combate.venenoPct') }, helps_capture: true, display: { icon: 'veneno', color: '#d890f0', applied: 'Envenenado', tick: 'gotas' } });
est('oscuras', 'A oscuras', { scope: 'field', duration: regla('combate.oscuridadRondas', 1), helps_capture: true, display: { applied: 'A oscuras', fx: 'dark' } });

// ---------- movimientos: cada propiedad suelta de antes pasa a ser un efecto
const R = (...rules) => rules.map(([p, when]) => when ? { when, p } : { p }), ESTADO = ['quema', 'veneno'];
const IA = {
  cometa: R([.9, { 'self.charge': { gte: 4 } }], [.5, { 'self.charge': 3 }], [0]), llamarada: R([.3, { 'target.status': 'quema' }], [.85]), destello: R([.95, { field: 'oscuras' }], [.5, { 'self.charge': { gte: 3 } }], [.35]),
  apagon: R([0, { any: [{ 'self.dodging': true }, { field: 'oscuras' }] }], [.7]), almena: R([0, { 'self.shield': { gt: 0 } }], [.55, { 'self.hp': { lt: .75 } }], [.3]), derrumbe: R([.9, { 'self.hp': { lt: .6 } }], [.6]),
  coro: R([0, { 'self.shield': { gt: 0 } }], [.5, { 'self.hp': { lt: .75 } }], [.25]), siega: R([.9, { 'self.hp': { lt: .6 } }], [.6]), hervor: R([.95, { 'target.status': ESTADO }], [.3]), caldo_espeso: R([.25, { 'target.status': 'veneno' }], [.85]),
  marejada: R([.85, { any: [{ 'self.streak': { gt: 0 } }, { 'self.last_move': 'marejada' }] }], [.55]), tapazo: R([.75, { 'target.charge': { gt: 0 } }], [.3]), juramento: R([.35]), estocada_helada: R([.8]), tormenta: R([0, { 'self.pending': true }], [.7]), chispazo: R([.8]),
  fractura: R([.6, { any: [{ 'self.defense': { gt: .7 } }, { 'target.shield': { gt: 0 } }] }], [.3]), rodar: R([.75]), tachon: R([.3, { 'target.disabled': true }], [.6]), pasar_pagina: R([.85, { 'target.last_move': { not_in: [null, 'golpe'] } }], [.1])
}, ordenIA = Object.keys(IA);
for (const [id, a] of Object.entries(ataques)) {
  const E = [], pon = (effect, params, x) => E.push({ effect, ...x, ...(params && Object.keys(params).length ? { params } : {}) }), mod = (k, v) => ({ value: v, mod: `ataques.${id}.${k}` }), hit = { phase: 'hit' }, after = { phase: 'after' };
  if (a.esquiva) pon('dodge'); if (a.oscurece) pon('set_field', { field: 'oscuras' }); if (a.muroPct) pon('shield', { fraction: mod('muroPct', a.muroPct) }); if (a.cura) pon('heal', { fraction: a.cura });
  if (a.anima) pon('apply_status', { status: 'animo' }); if (a.daCarga) pon('gain_charge', { amount: a.daCarga }); if (a.provoca) pon('apply_status', { status: 'provoca' }); if (a.contraataca) pon('counter', { power: a.potenciaContra }); if (a.copia) pon('copy_move');
  if (a.categoria !== 'estado' && !a.contraataca) {
    const p = {}, terms = [], multipliers = [];
    if (a.potenciaPorDefensa) terms.push({ source: 'defense', factor: a.potenciaPorDefensa }); if (a.potenciaPorRepetir) terms.push({ source: 'streak', factor: a.potenciaPorRepetir, max: a.repeticionesMax }); if (a.potenciaPorCarga) terms.push({ source: 'charge', factor: a.potenciaPorCarga }); if (a.potenciaVidaPerdida) terms.push({ source: 'hp_missing', factor: mod('potenciaVidaPerdida', a.potenciaVidaPerdida) });
    if (a.multEstado) multipliers.push({ when: { 'target.status': ESTADO }, multiply: a.multEstado }); if (a.multOscuras) multipliers.push({ when: { field: 'oscuras' }, multiply: mod('multOscuras', a.multOscuras) });
    if (terms.length) p.terms = terms; if (multipliers.length) p.multipliers = multipliers; if (a.golpes) p.hits = a.golpes; if (a.atraviesaMuro) p.pierce_shield = true; if (a.retraso) p.delay = a.retraso; pon('damage', p);
  }
  if (a.quema) pon('apply_status', { status: 'quema' }, hit); if (a.envenena) pon('apply_status', { status: 'veneno' }, hit); if (a.robaCarga) pon('steal_charge', { amount: 1 }, hit); if (a.frena) pon('apply_status', { status: 'freno' }, hit); if (a.debilita) pon('apply_status', { status: 'debil' }, hit); if (a.bloquea) pon('disable_move', null, hit);
  if (a.drena) pon('drain', { fraction: a.drena }, after); if (a.retroceso) pon('recoil', { fraction: a.retroceso }, after); if (a.pierdeDefensa) pon('modify_stat', { stat: 'defense', fraction: -a.pierdeDefensa, limit: .5 }, after);
  const todo = a.coste === 'todo';
  T.moves.push({ id, name: a.nombre, description: a.texto, type_id: a.tipo === 'propio' ? undefined : a.tipo, category: { fisico: 'physical', especial: 'special', estado: 'status' }[a.categoria], power: a.potencia || undefined, priority: a.prioridad ?? 0, target: { uno: 'opponent', area: 'all_opponents', propio: 'self', aliadas: 'all_allies' }[a.alcance],
    charge_cost: todo ? { all: true, min: a.costeMin, ...(id === 'cometa' ? { keep: { value: 0, mod: 'cometa_conserva_1' } } : {}) } : a.coste, ai: IA[id] ? { order: ordenIA.indexOf(id) + 1, rules: IA[id] } : a.ia === false ? false : undefined });
  E.forEach((e, i) => T.move_effects.push({ id: `${id}.${i + 1}`, move_id: id, order: i + 1, ...e }));
}

// ---------- habilidades
const gancho = e => [e.multVidaBaja && { hook: 'damage_dealt', own_type: true, when: { 'self.hp': { lt: e.vidaBaja } }, multiply: e.multVidaBaja }, e.multPropio && { hook: 'damage_dealt', own_type: true, multiply: e.multPropio }, e.multVelocidad && { hook: 'speed', multiply: e.multVelocidad }, e.cargaExtra && { hook: 'enter_battle', charge: e.cargaExtra }, e.cargaAlDerrotar && { hook: 'on_ko', charge: e.cargaAlDerrotar }, e.multContraEstado && { hook: 'damage_dealt', when: { 'target.status': ['quema', 'veneno', 'debil', 'freno'] }, multiply: e.multContraEstado }, e.multOscuras && { hook: 'damage_dealt', when: { field: 'oscuras' }, multiply: e.multOscuras }, e.devuelve && { hook: 'contact_damage', fraction: e.devuelve }, e.multRecibido && { hook: 'damage_taken', multiply: e.multRecibido }, e.aguanta && { hook: 'survive_ko' }, e.curaRonda && { hook: 'round_end', heal_fraction: e.curaRonda }, e.sinQuemaNiVeneno && { hook: 'status_immunity', status: ESTADO }].filter(Boolean);
for (const [id, h] of Object.entries(hab)) T.abilities.push({ id, name: h.nombre, description: h.texto, effects: gancho(h.efecto) });

// ---------- criaturas y dibujos. Lo que antes estaba escrito en criaturas/actor.js y combate/animaciones.js son ahora recursos
const BRILLO = { // [r, g, b, x, y]: "above" mayor que, "below" menor que; vale la primera que se cumple
  brasilla: [{ above: { r: 225, g: 105, x: 38 }, below: { b: 170, y: 46 }, v: .8 }, { above: { r: 240, g: 170 }, below: { b: 170 }, v: .55 }], candilo: [{ above: { y: 50, r: 230, g: 140 }, v: .95 }, { above: { r: 240, g: 200 }, below: { b: 170 }, v: .7 }], torrecol: [{ above: { x: 38, y: 18, r: 220 }, below: { x: 48, y: 31 }, v: .95 }],
  calderana: [{ above: { y: 49, r: 200, g: 60 }, v: .9 }, { above: { g: 200 }, below: { r: 190, b: 120 }, v: .4 }], borrasco: [{ above: { r: 230, g: 205 }, below: { b: 130 }, v: .8 }], gelmo: [{ above: { b: 240, r: 150 }, below: { x: 32 }, v: .5 }], geodillo: [{ above: { r: 220, b: 190 }, below: { g: 190 }, v: .4 }], polibro: [{ above: { g: 200, b: 190 }, below: { r: 150 }, v: .6 }], cofrejo: [{ above: { x: 36, r: 240, g: 200 }, below: { b: 120 }, v: .3 }]
};
const LUZ = { brasilla: { light_power: 1, light_side: .6, embers: 'fuego' }, candilo: { light_power: 1 } };
Object.assign(T, deFichas(T, B.map(b => { if (!b.sprite) return b; const { accion, ...m } = b.sprite; return { ...b, sprite: { ...m, ...(BRILLO[b.clave] ? { glow: BRILLO[b.clave] } : {}), ...LUZ[b.clave] } }; })));
T.creatures.find(q => q.id === 'candilo').traits = ['reveals_map'];
for (const b of B) if (b.sprite?.accion) { const path = `/criaturas/sprites/${b.id}_accion.gif`; T.assets.push({ id: `${b.clave}.attack`, role: 'attack', creature_id: b.clave, path, frames: [0, 1] }, { id: `${b.clave}.hurt`, role: 'hurt', creature_id: b.clave, path, frames: [2, 3] }); }
T.assets.push({ id: 'placeholder', role: 'placeholder', path: '/criaturas/sprites/0.gif' });
const FORMA = { golpe: 'golpe', llamarada: 'aliento', cometa: 'meteoro', apagon: 'oscuro', destello: 'rayo', almena: 'muro', derrumbe: 'caida', coro: 'muro', siega: 'proy',
  tapazo: 'melee', estocada_helada: 'melee', rodar: 'melee', hervor: 'aliento', marejada: 'aliento', chispazo: 'rayo', caldo_espeso: 'proy', tormenta: 'aura', fractura: 'proy', juramento: 'aura', tachon: 'melee', pasar_pagina: 'aura', abanico: 'lluvia', savia: 'cura', embestida_ignea: 'melee', pisoton: 'melee', oleaje: 'ola', planeo: 'picado', aguijon_doble: 'melee', filo_voltio: 'melee', te_amargo: 'proy', vaho: 'aliento', colmillo_rubi: 'melee', alud: 'caida', mordisco_floral: 'melee', polen: 'proy', coletazo: 'melee', abrazo: 'melee', burbujas: 'proy', canto_coral: 'cura', cornada_chispa: 'rayo', estatica: 'chispa',
  media_luna: 'luna', nana: 'onda', erupcion: 'pilar', tenaza: 'melee', ventisca: 'lluvia', picado: 'picado', vara_bambu: 'melee', brote: 'cura', tajo_petalo: 'melee', danza: 'animo', taladro: 'melee', coraza: 'muro', dentellada: 'melee', senuelo: 'muro', tanido: 'onda', toque_difuntos: 'aura', zarpas: 'melee', acecho: 'picado', nube_dulce: 'proy', lana: 'muro', aguijon_lento: 'melee', arena_tiempo: 'lluvia', hojarasca: 'lluvia', cornamenta: 'melee', zarpazo_rayo: 'melee', mirada_negra: 'rayo', temblor: 'pilar', caparazon: 'muro', llama_solar: 'aliento', caida_sol: 'picado', marea_jade: 'ola', aliento_jade: 'aliento', puno_volcan: 'melee', mar_lava: 'ola', nucleo: 'animo', corona_solar: 'corona', eclipse: 'oscuro', pluma_filo: 'picado', astas_rayo: 'rayo', maremoto: 'aura', espiral: 'melee' };
const REMATE = {}, de = (r, ...ids) => ids.forEach(i => { REMATE[i] = r; });
de('mordisco', 'tenaza', 'dentellada', 'colmillo_rubi', 'mordisco_floral', 'abrazo'); de('impacto', 'pisoton', 'cornamenta', 'embestida_ignea'); de('taladro', 'taladro'); de('llamas', 'coletazo'); de('descarga', 'filo_voltio', 'zarpazo_rayo'); de('petalos', 'espiral', 'tajo_petalo'); de('nube_veneno', 'aguijon_lento', 'te_amargo', 'polen'); de('nube', 'nube_dulce'); de('burbujas', 'burbujas'); de('volcan', 'puno_volcan');
const VARIA = { ventisca: 'nieve', arena_tiempo: 'arena', temblor: 'tierra', caida_sol: 'sol', rodar: 'rueda', taladro: 'rueda', destello: 'luz' }, CAE = { tormenta: 'relampago', maremoto: 'ola' }, SONIDO = ['llamarada', 'cometa', 'apagon', 'destello', 'almena', 'derrumbe', 'tapazo', 'estocada_helada', 'rodar', 'hervor', 'marejada', 'chispazo', 'caldo_espeso', 'tormenta', 'fractura', 'juramento', 'tachon', 'pasar_pagina'];
for (const id of Object.keys(ataques)) { const meta = { shape: FORMA[id] ?? 'proy' }; if (SONIDO.includes(id)) meta.sound = id; if (id === 'siega') meta.sound = 'tachon'; if (REMATE[id]) meta.finish = REMATE[id]; if (VARIA[id]) meta.style = VARIA[id]; if (CAE[id]) meta.landing = CAE[id]; T.assets.push({ id: `move.${id}`, role: 'move_animation', move_id: id, meta }); }

// ---------- reparto de la partida
const J = JSON.stringify, juego = { note: 'Quién sale en la partida. Opcional: lo que falte se deduce de las criaturas del paquete.', starters: ['candilo', 'brasilla', 'torrecol'], default_starters: ['brasilla', 'candilo'], title_creature: 'brasilla', first_encounters: Object.fromEntries(Object.entries(partida.starters).map(([k, v]) => [k, v.primera])), bosses: partida.jefes.lista, trainers: Object.fromEntries(Object.entries(equipos.lista).map(([k, t]) => [k, t.criaturas])) };
const linea = (o, s = '  ') => '{\n' + Object.entries(o).map(([k, v]) => `${s}${J(k)}: ${v && typeof v === 'object' && !Array.isArray(v) && s === '  ' ? linea(v, '    ') : J(v)}`).join(',\n') + `\n${s.slice(2)}}`;
mkdirSync(sale, { recursive: true });
writeFileSync(sale + '/manifest.json', linea({ id: 'umbral', game: true, name: 'Umbral', version: '1.0.0', schema_version: VERSION_ESQUEMA, description: 'El catálogo original del juego', basic_move: 'golpe', content_versions: ['1.0'], default_content_version: '1.0' }) + '\n');
for (const a of ARCHIVOS) writeFileSync(`${sale}/${a}.json`, escribeArchivo(a, T)); writeFileSync(sale + '/game.json', linea(juego) + '\n');

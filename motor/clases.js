// Reglas de las clases de entrenador (roguelike/entrenador.json) que no caben en un gancho de habilidad. Sin gráficos ni nombres propios.
// La criatura las lleva en c.mods['entrenador.clases'] = { regla: [efecto, …] }. Lo que va con "hook" entra por habilidades.js, como cualquier pasiva.
//   first_attack       { multiply }             daño de quien ataca antes que nadie en la ronda
//   start_team_status  { status, rounds }       estado para todo su bando durante las primeras rondas, también para quien entra después
//   start_foe_status   { status, count }        estado para tantos rivales, al azar, al empezar el combate
//   status_chance      { status: [], multiply } más probabilidad de que sus movimientos pongan esos estados
//   strong_status      { status: [], tick, skip, cure }  los estados que pone: por cuánto se multiplica su daño, probabilidad de perder el turno y por cuánto la de curarse solo
//   sure_raises        {}                       las subidas de características de sus movimientos que dependen de la suerte salen siempre
//   raise_bonus        { add }                  niveles de más en cada subida
//   keep_stages        {}                       conserva los niveles de sus características al retirarse
//   splash             { fraction }             sus ataques a un solo rival dan también al otro con esa parte de la potencia
//   spread_status      { chance }               probabilidad de que el estado que causa pase a la pareja del rival
//   share_heal         { fraction }             parte de cada cura que recibe también quien tiene al lado
//   min_crit           { chance }               probabilidad mínima de golpe crítico
//   pierce_immunity    { types: [], over: [] }  sus ataques de esos tipos no cuentan esos tipos del rival si son inmunes
//   never_miss         {}                       no falla por precisión
//   win_heal           { fraction }             vida que recupera el equipo al ganar a un entrenador (lo lee roguelike/entrenador.js)
export const REGLAS = {
  first_attack: { multiply: 'num' }, start_team_status: { status: 'id', rounds: 'num' }, start_foe_status: { status: 'id', count: 'num' }, status_chance: { status: 'ids', multiply: 'num' }, strong_status: { status: 'ids' }, sure_raises: {}, raise_bonus: { add: 'num' }, keep_stages: {},
  splash: { fraction: 'num' }, spread_status: { chance: 'num' }, share_heal: { fraction: 'num' }, min_crit: { chance: 'num' }, pierce_immunity: { types: 'ids', over: 'ids' }, never_miss: {}, win_heal: { fraction: 'num' }
};
const NADA = [], lista = v => Array.isArray(v) ? v : [v];
export const reglas = (c, regla) => c?.mods?.['entrenador.clases']?.[regla] ?? NADA;
export const tiene = (c, regla) => reglas(c, regla).length > 0;
export const suma = (c, regla, k) => reglas(c, regla).reduce((s, e) => s + e[k], 0);
const producto = (c, regla, k, vale = () => true) => reglas(c, regla).reduce((m, e) => vale(e) ? m * e[k] : m, 1);

// ---------- daño y precisión
export const multPrimero = c => c.abre ? producto(c, 'first_attack', 'multiply') : 1;
export const criticoMinimo = (c, p) => Math.max(p, ...reglas(c, 'min_crit').map(e => e.chance));
// Los tipos del rival que cuentan contra un ataque de c: se quitan los que serían inmunes si una regla los atraviesa. mult(tipo, tipos): la tabla
export const tiposQueCuentan = (c, tipo, tipos, mult) => { const L = reglas(c, 'pierce_immunity').filter(e => lista(e.types).includes(tipo)); return L.length ? tipos.filter(t => !L.some(e => lista(e.over).includes(t)) || mult(tipo, [t]) > 0) : tipos; };
// ---------- estados y características
// Las reglas que hacen que un efecto de un movimiento de c salga más a menudo
export const masProbable = (c, e) => e.effect === 'apply_status' ? reglas(c, 'status_chance').filter(r => lista(r.status).includes(e.status)) : reglas(c, 'sure_raises');
// La probabilidad con la que sale un efecto de un movimiento de c
export function probabilidad(c, e) {
  if (e.chance === null || e.chance === undefined || e.chance >= 1) return e.chance;
  if (e.effect === 'apply_status' && e.target !== 'self') return Math.min(1, e.chance * producto(c, 'status_chance', 'multiply', r => lista(r.status).includes(e.status)));
  return e.effect === 'modify_stat' && (e.stages ?? e.fraction) > 0 && e.target !== 'target' && tiene(c, 'sure_raises') ? 1 : e.chance;
}
// Niveles que cambia de verdad una característica de c: las subidas crecen con raise_bonus
export const niveles = (c, n) => n > 0 ? n + suma(c, 'raise_bonus', 'add') : n;
// Lo que se apunta en un estado al ponerlo: cómo de fuerte es y si puede pasar a la pareja
export function marcaEstado(c, id, quien, def) {
  if (c === quien || def.beneficial) return {};
  const L = reglas(quien, 'strong_status').filter(e => lista(e.status).includes(id)), fuerte = Object.assign({}, ...L.map(({ tick, skip, cure, fuente }) => ({ ...(fuente ? { fuente } : {}), ...(tick === undefined ? {} : { tick }), ...(skip === undefined ? {} : { skip }), ...(cure === undefined ? {} : { cure }) })));
  return { ...(L.length ? { fuerte } : {}), ...(tiene(quien, 'spread_status') ? { pasa: quien } : {}) };
}

// ---------- lo que necesita las piezas del motor. m: { estados, rnd, ponEstado, avisa }
export function crearClases(m) {
  const vivas = L => (L ?? NADA).filter(c => c && c.vida > 0), pareja = (lado, c) => vivas(lado).find(q => q !== c);
  // Estados recién puestos que pasan a la pareja. No se encadenan: el que llega así ya no pasa a nadie
  function contagia(lados, ev) {
    for (const lado of lados) for (const c of lado ?? NADA) for (const id of Object.keys(c?.estados ?? {})) {
      const quien = c.estados[id].pasa; if (!quien) continue; delete c.estados[id].pasa;
      const otra = pareja(lado, c); if (!otra || m.estados.tiene(otra, id) || m.rnd() >= Math.max(...reglas(quien, 'spread_status').map(e => e.chance))) continue;
      if (m.ponEstado(otra, id, quien, ev)) { delete otra.estados[id]?.pasa; m.avisa(reglas(quien, 'spread_status')); }
    }
  }
  // Lo que le toca a la pareja de c cuando c se cura v. Devuelve { c, valor } o null, y ya lo suma
  function reparte(lado, c, v) {
    const parte = suma(c, 'share_heal', 'fraction'), otra = parte && v > 0 && pareja(lado, c); if (!otra) return null;
    const n = Math.min(otra.vidaMax - otra.vida, Math.round(v * parte)); if (!(n > 0)) return null; otra.vida += n; m.avisa(reglas(c, 'share_heal')); return { c: otra, valor: n };
  }
  // Se pasa al acabar una acción: ev.efectos trae las curas que ha habido
  function tras(lados, ev) {
    contagia(lados, ev);
    for (const e of ev.efectos.filter(e => e.tipo === 'cura')) { const r = reparte(lados.find(l => l?.includes(e.c)), e.c, e.valor); if (r) ev.efectos.push({ ...r, tipo: 'cura' }); }
  }
  // Principio del combate: lo pone la primera criatura que llega de cada bando y vale para todo él. b.arranque[lado] = [{ status, quedan }]
  function arranca(b, lado, c, ev) {
    const pon = (q, s, quien, rondas) => { if (m.ponEstado(q, s, quien, ev, rondas)) { ev.efectos.at(-1).clase = true; return true; } };
    if (lado === undefined) return; b.arranque ??= [null, null];
    if (!b.arranque[lado]) {
      b.arranque[lado] = reglas(c, 'start_team_status').map(e => ({ status: e.status, quedan: e.rounds, ...(e.fuente ? { fuente: e.fuente } : {}) }));
      for (const e of reglas(c, 'start_foe_status')) { const L = vivas(b.lados[1 - lado]).filter(q => !m.estados.tiene(q, e.status) && m.estados.entra(q, e.status)); for (let k = 0; k < e.count && L.length; k++) pon(L.splice(Math.floor(m.rnd() * L.length), 1)[0], e.status, c) && m.avisa([e]); }
    }
    for (const a of b.arranque[lado]) if (a.quedan > 0 && pon(c, a.status, c, a.quedan)) m.avisa([a]);
  }
  const finRonda = b => { for (const L of b.arranque ?? NADA) for (const a of L ?? NADA) a.quedan--; };
  return { contagia, reparte, tras, arranca, finRonda };
}

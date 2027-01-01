// Piezas de las fichas: la cabecera con la criatura en escena, el hexágono de características, las filas de movimientos y su detalle.
// Las usan el Umbrario (umbrario.js), el Equipo (equipo-ui.js) y la ficha del combate (combate-ui.js). Solo dibujan; el aspecto está en ficha-ui.css.
import { icon, TC, TN } from './icons.js';
import { escena } from './menu-arte.js';
import { TXT } from './ui.js';
import { queHace } from './combate-ui.js';

export const STAT = { vida: 'Vida', ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Atq. esp.', defensaEsp: 'Def. esp.', velocidad: 'Velocidad' };
export const CAT = { fisico: 'Físico', especial: 'Especial', estado: 'Estado' }, COLCAT = { fisico: '#ff9a54', especial: '#7cb4ff', estado: '#d8d0c0' };
const ALCANCE = { uno: 'Un rival', area: 'Los dos rivales', aliadas: 'Las dos aliadas', azar: 'Un rival al azar', propio: 'Quien lo usa' };
export const tipoDe = (D, a, q) => D.ataques[a].tipo === 'propio' ? q.tipoGolpe : D.ataques[a].tipo;
export const pil = t => `<span class="pil" style="--c:${TC[t]}">${icon(t, '#fffaf0', 1.5)}${TN[t]}</span>`;
export const dulce = n => `${icon('caramelo', '#ff9ac0', 2)}${n}`;
export const signo = m => '×' + String(m).replace('.', ',');
// La eficacia de un golpe, dicha con palabras. Nunca dice cuánto daño hará
export const eficacia = m => m === 0 ? '<b class="dn">No le afecta</b>' : m > 1.05 ? `<b class="up">Muy eficaz ${signo(m)}</b>` : m < .95 ? `<b class="dn">Poco eficaz ${signo(m)}</b>` : 'Eficacia normal';

// Cabecera de una ficha. num, nombre y pie ya vienen como HTML; dib es el dibujo; paso: con flechas para ir a la anterior y a la siguiente
export function cabeza({ tipos = [], num = '', nombre, pie = '', dib, paso = false, volver = '' }) {
  const [a = 'normal', b = a] = tipos;
  return `<header class="fh" style="--c:${TC[a]};--c2:${TC[b]};background-image:url(${escena(TC[a], TC[b])})">${volver ? `<button class="vuelve" data-a="fuera">◀ ${volver}</button>` : ''}<div class="fn">${num ? `<small>${num}</small>` : ''}<h2>${nombre}</h2>${tipos.length ? `<div class="pils">${tipos.map(pil).join('')}</div>` : ''}${pie}</div><div class="fd">${dib}</div>${paso ? '<button class="ps an" data-a="paso" data-v="-1" aria-label="Anterior">▲</button><button class="ps si" data-a="paso" data-v="1" aria-label="Siguiente">▼</button>' : ''}</header>`;
}
// Pestañas de una ficha. L: [clave, nombre, icono, aviso]; no: las que aún no se pueden mirar
export const pestanas = (a, L, on, no = []) => `<div class="pst" role="tablist">${L.map(([k, n, ic, av], i) => `<button role="tab" data-a="${a}" data-v="${k}" aria-selected="${k === on}" class="${k === on ? 'on' : ''}" ${no.includes(k) ? 'disabled' : ''}>${icon(no.includes(k) ? 'cerradura' : ic, k === on ? '#ffe08a' : '#e8d0b0', 2)}<span>${n}</span>${av ? '<u></u>' : ''}<kbd>${i + 1}</kbd></button>`).join('')}</div>`;
// Dato suelto: título pequeño y valor
export const dato = (t, v, cls = '') => `<div class="dt ${cls}"><small>${t}</small><b>${v}</b></div>`;

// Orden de las puntas, desde arriba y como las agujas del reloj
export const PUNTAS = ['vida', 'ataque', 'defensa', 'velocidad', 'defensaEsp', 'ataqueEsp'];
const punta = (i, r) => { const a = (i * 60 - 90) * Math.PI / 180; return [130 + Math.cos(a) * r * 78, 112 + Math.sin(a) * r * 78]; }, poli = f => PUNTAS.map((k, i) => punta(i, f(k)).map(v => Math.round(v)).join()).join(' ');
// Hexágono de características. v: { vida: 0..1… }; antes: la forma sin mejorar, de fondo; valor: { vida: 82… }; sube y baja, las de la naturaleza
export function hexagono(v, { antes, valor, sube, baja, color = '#8af0dc' } = {}) {
  const f = q => k => Math.max(.07, Math.min(1, q[k] || 0));
  return `<svg class="hex" viewBox="0 0 260 226" style="--c:${color}" role="img" aria-label="Características"><polygon class="h0" points="${poli(() => 1)}"/>${[.75, .5, .25].map(r => `<polygon class="h1" points="${poli(() => r)}"/>`).join('')}${PUNTAS.map((k, i) => { const [x, y] = punta(i, 1); return `<path class="h1" d="M130 112L${x | 0} ${y | 0}"/>`; }).join('')}${antes ? `<polygon class="h2" points="${poli(f(antes))}"/>` : ''}<polygon class="h3" points="${poli(f(v))}"/>${PUNTAS.map((k, i) => { const [x, y] = punta(i, f(v)(k)); return `<rect class="h4" x="${Math.round(x) - 3}" y="${Math.round(y) - 3}" width="6" height="6"/>`; }).join('')}${PUNTAS.map((k, i) => { const [x, y] = punta(i, 1), an = i % 3 ? x > 130 ? 'start' : 'end' : 'middle', X = i % 3 ? x + (x > 130 ? 7 : -7) : x, Y = i === 0 ? y - (valor ? 19 : 7) : i === 3 ? y + 17 : y - 2, c = k === sube ? 'up' : k === baja ? 'dn' : ''; return `<text class="${c}" x="${X | 0}" y="${Y | 0}" text-anchor="${an}">${STAT[k]}${c ? c === 'up' ? ' ▲' : ' ▼' : ''}${valor ? `<tspan x="${X | 0}" dy="${i === 3 ? 15 : 16}">${valor[k]}</tspan>` : ''}</text>`; }).join('')}</svg>`;
}
// Con qué se compara cada característica: un valor muy alto del catálogo, que llena el hexágono. Así vale para cualquier escala que traiga un mod
let topes, deQuien; export function tope(D) { if (deQuien !== D) { deQuien = D; const Q = Object.values(D.criaturas).filter(q => q.rareza !== 'jefe'); topes = Object.fromEntries(Object.keys(STAT).map(k => { const L = Q.map(q => q[k]).sort((a, b) => a - b); return [k, L[Math.floor(L.length * .97)] || 1]; })); } return topes; }
export const formaDe = (D, q) => Object.fromEntries(Object.keys(STAT).map(k => [k, q[k] / tope(D)[k]]));

// Una fila de movimiento, del color de su tipo. nivel: cuándo se aprende; pp: los que quedan; cls: 'on', 'lk'…; ex: lo que va detrás, fuera del botón
export function fila(g, a, q, { nivel, pp, cls = '', ex = '', on = false } = {}) {
  const x = g.D.ataques[a], t = tipoDe(g.D, a, q), k = pp === undefined || !x.pp ? '' : pp <= 0 ? 'cero' : pp <= x.pp / 4 ? 'poco' : '';
  return `<div class="mf ${cls} ${on ? 'on' : ''}" style="--c:${TC[t]}"><button data-a="mov" data-v="${a}" aria-pressed="${on}">${nivel === undefined ? '' : `<i class="nl">${nivel <= 1 ? 'Inicio' : `Nv ${nivel}`}</i>`}<span class="tq">${icon(t, '#fffaf0', 2)}</span><b>${x.nombre}</b><span class="ct" title="${CAT[x.categoria] || ''}">${icon(x.categoria, COLCAT[x.categoria] || '#fff', 1.5)}</span><span class="pw">${x.potencia ? Math.round(x.potencia) : '–'}</span><span class="pq ${k}">${x.pp ? `${pp === undefined ? '' : `${pp}/`}${x.pp}` : '–'}</span></button>${ex}</div>`;
}
export const titulos = (nivel, ex = '') => `<div class="mt ${nivel ? 'cn' : ''}">${nivel ? '<span>Nivel</span>' : ''}<span class="mv">Movimiento</span><span>Pot.</span><span>PP</span>${ex ? `<span class="ex">${ex}</span>` : ''}</div>`;
// Qué hace un movimiento además de pegar, contado con sus propios números: vale también para los que trae un mod. c: quien lo usa, si se sabe
const ESTAD = { attack: 'ataque', defense: 'defensa', sp_attack: 'ataque especial', sp_defense: 'defensa especial', speed: 'velocidad', accuracy: 'precisión', evasion: 'evasión' }, QUIEN = { target: 'al rival', self: 'a sí misma', all_allies: 'a todo tu lado', other_ally: 'a su compañera' };
// Las condiciones que se pueden decir en pocas palabras: el campo, o llevar un objeto
const dichas = (w, est) => !w ? '' : w.field && typeof w.field === 'string' ? ` con ${est(w.field)?.name ?? 'cierto campo'}` : Array.isArray(w.field) ? ` con ${w.field.map(f => est(f)?.name).filter(Boolean).join(' o ')}` : w['target.held_item'] ? ' si el rival lleva un objeto' : w['move.effectiveness'] ? ' si es muy eficaz' : '';
export function efectos(g, a, c = null) {
  const { D, M } = g, x = D.ataques[a], pct = v => `${Math.round(Math.abs(typeof v === 'object' ? M.valor(c, v) : v) * 100)}%`, L = [], pon = (ic, color, t) => L.push([ic, color, t]), est = id => D.ordenEstados?.includes(id) || M.estados.def(id) ? M.estados.def(id) : null;
  for (const e of x.efectos) {
    const p = e.chance > 0 && e.chance < 1 ? `${Math.round(e.chance * 100)}% de ` : '', q = QUIEN[e.target] ?? '', de = { target: 'del rival', self: 'propia', all_allies: 'de todo tu lado', other_ally: 'de su compañera' }[e.target] ?? '';
    if (e.effect === 'damage') { const h = e.hits; if (h && h !== 1) pon('combate', '#ff9a54', Array.isArray(h) ? `Golpea de ${h[0]} a ${h[1]} veces` : `Golpea ${h} veces`); if (e.delay) pon('lento', '#7cb4ff', `Cae ${e.delay === 1 ? 'una ronda' : `${e.delay} rondas`} después`); if (e.pierce_shield) pon('escudo', '#c4c8dc', 'Atraviesa los muros');
      if (e.pierce_dodge) pon('escudo', '#c4c8dc', 'Atraviesa las protecciones'); if (e.always_crit) pon('combate', '#ff5a4a', 'Siempre es un golpe crítico'); if (e.fixed) pon('combate', '#ff9a54', `Quita siempre ${e.fixed} de vida`); if (e.needs) pon('duda', '#ff8a7a', e.needs['self.rounds'] !== undefined ? 'Solo funciona en su primer turno en el campo' : e.needs['target.choice'] ? 'Falla si el rival no va a atacar o ya lo ha hecho' : 'Falla si no se da su condición'); if (e.crash) pon('debil', '#ff8a7a', `Si falla, pierde el ${pct(e.crash)} de su vida`);
      if (e.attack_from) pon('sube', '#ffd45a', { defense: 'Pega con su defensa en vez de con su ataque', target: 'Pega con el ataque del rival', best: 'Pega con su mejor ataque, físico o especial' }[e.attack_from]); if (e.defend_with === 'defense') pon('baja', '#ffd45a', 'Se mide con la defensa física del rival'); if (e.ignores_ability) pon('ojo', '#b896f0', 'Ignora la habilidad del rival'); if (e.ignores_immunity) pon('ojo', '#b896f0', 'Alcanza también a los tipos inmunes'); if (e.thaws) pon('hoguera', '#ff8a3c', `Le quita ${e.thaws.map(s => est(s)?.name.toLowerCase()).filter(Boolean).join(' y ')} a quien lo usa`);
      if (e.sure_when) pon('ojo', '#8ad0f8', `No falla${dichas(e.sure_when, est)}`); if (e.instant_when) pon('electrico', '#ffd83c', `No tiene que esperar${dichas(e.instant_when, est)}`); if (e.priority_when) pon('electrico', '#ffd83c', `Actúa antes que los demás${dichas(e.priority_when, est)}`); for (const q of e.multipliers ?? []) if (dichas(q.when, est) && typeof q.multiply === 'number') pon('sube', '#ffd45a', `Pega un ${Math.round((q.multiply - 1) * 100)}% más${dichas(q.when, est)}`); if (e.terms?.length) pon('sube', '#ffd45a', 'Su potencia cambia según el momento'); }
    else if (e.effect === 'apply_status') { const d = est(e.status); if (d) { const h = queHace(d, M, c); pon(d.display?.icon || 'duda', d.display?.color || '#d8c8e8', `${p ? `${p}poner` : 'Pone'} <b>${d.name}</b> ${q}${h ? `: ${h}` : ''}`); } }
    else if (e.effect === 'modify_stat') { const n = e.stages, mas = (n ?? e.fraction) > 0; pon(mas ? 'sube' : 'baja', mas ? '#8ddc5c' : '#ff8a7a', `${p ? `${p}${mas ? 'subir' : 'bajar'}` : mas ? 'Sube' : 'Baja'} ${e.stat === 'attack' ? 'el' : e.stat === 'sp_attack' ? 'el' : 'la'} <b>${ESTAD[e.stat] ?? e.stat}</b> ${de === 'propia' && /attack/.test(e.stat) ? 'propio' : de} ${n ? `${Math.abs(n)} ${Math.abs(n) === 1 ? 'nivel' : 'niveles'}` : `un ${pct(e.fraction)}`}`); }
    else if (e.effect === 'heal') pon('hoguera', '#8ddc5c', `Cura un ${pct(e.fraction)} de la vida ${q}${e.delay ? ', al final de la ronda siguiente' : ''}${dichas(e.conditions, est)}`); else if (e.effect === 'drain') pon('hoguera', '#8ddc5c', `Recupera el ${pct(e.fraction)} del daño que hace`); else if (e.effect === 'recoil') pon('debil', '#ff8a7a', `Se hace daño: el ${pct(e.fraction)} de lo que pega`);
    else if (e.effect === 'shield') pon('escudo', '#c4c8dc', `Levanta un muro que absorbe el ${pct(e.fraction)} de la vida ${q}`); else if (e.effect === 'dodge') { pon('ojo', '#b896f0', e.whole_round ? 'Se protege de todo durante esta ronda' : 'Esquiva el próximo golpe'); if (e.fades) pon('baja', '#ff8a7a', 'Puede no salir si se repite seguido'); if (e.contact_fraction) pon('debil', '#ff8a7a', `Quien le pega de cerca pierde el ${pct(e.contact_fraction)} de su vida`); if (e.stat) pon('baja', '#ff8a7a', `A quien le pega de cerca le baja ${/attack/.test(e.stat) ? 'el' : 'la'} ${ESTAD[e.stat] ?? e.stat}`); } else if (e.effect === 'counter') pon('sombra', '#b896f0', 'Devuelve el próximo golpe que reciba');
    else if (e.effect === 'gain_charge') pon('sube', '#8af0dc', `${p ? `${p}devolver` : 'Devuelve'} ${e.amount} PP ${q}`); else if (e.effect === 'steal_charge') pon('baja', '#ff8a7a', `Quita ${e.amount ?? 1} PP al rival`); else if (e.effect === 'disable_move') pon('cerradura', '#ff8a7a', e.target === 'self' ? 'No puede usarse dos rondas seguidas' : 'Bloquea el último movimiento del rival'); else if (e.effect === 'copy_move') pon('cambio', '#8af0dc', 'Copia el último movimiento del rival');
    else if (e.effect === 'remove_status') pon('luz', '#ffe08a', `Limpia los estados ${de}`); else if (e.effect === 'set_field') { const d = est(e.field); if (d) { const h = queHace(d, M, c); pon(d.display?.icon || 'ojo', d.display?.color || '#ffe08a', `Cambia el campo: <b>${d.name}</b>${h ? `, ${h}` : ''}`); } } else if (e.effect === 'clear_field') pon('luz', '#ffe08a', 'Limpia el campo'); else if (e.effect === 'change_form') pon('cambio', '#8af0dc', 'Cambia de forma');
    else if (e.effect === 'switch_out') pon('cambio', '#8af0dc', e.passes ? 'Se retira y quien sale hereda sus subidas y bajadas de características' : 'Después se retira y sale otra del equipo'); else if (e.effect === 'force_out') pon('cambio', '#8af0dc', 'Echa al rival: sale otra de su equipo, a suertes'); else if (e.effect === 'rampage') pon('cambio', '#ff8a7a', `Lo repite ${[].concat(e.rounds).join(' o ')} rondas${e.status ? ` y acaba con ${est(e.status)?.name.toLowerCase()}` : ''}`); else if (e.effect === 'hp_cost') pon('debil', '#ff8a7a', `Pierde el ${pct(e.fraction)} de su vida${e.conditions?.['self.type'] ? `, si es de tipo ${D.tipos[e.conditions['self.type']]?.nombre.toLowerCase()}` : ''}`); else if (e.effect === 'remove_item') pon('baja', '#ff8a7a', 'Le quita el objeto al rival hasta que acabe el combate'); else if (e.effect === 'set_trap') pon('debil', '#dcb468', `Quien salga después en el lado rival pierde vida${e.type ? `, según lo débil que sea a ${D.tipos[e.type]?.nombre.toLowerCase()}` : ''}`); else if (e.effect === 'clear_traps') pon('luz', '#ffe08a', e.both ? 'Quita las trampas de los dos lados' : 'Quita las trampas de su lado');
  }
  if (x.prioridad) pon('electrico', '#ffd83c', x.prioridad > 0 ? 'Actúa antes que los demás' : 'Actúa después de los demás'); if (x.provoca) pon('diana', '#ff8a7a', 'Atrae los ataques de los rivales');
  return L.length ? `<ul class="ef">${[...new Map(L.map(q => [q[2], q])).values()].map(([ic, k, t]) => `<li>${icon(ic, k, 2)}<span>${t.trim()}</span></li>`).join('')}</ul>` : '';
}
// Todo lo de un movimiento
export function detalle(g, a, q, pp, mas = '') {
  const x = a && g.D.ataques[a]; if (!x) return ''; const t = tipoDe(g.D, a, q);
  return `<div class="dm" style="--c:${TC[t]}"><div class="d1"><b>${x.nombre}</b>${pil(t)}<span class="cg">${icon(x.categoria, COLCAT[x.categoria] || '#fff', 1.5)}${CAT[x.categoria] || ''}</span></div><div class="d2">${dato('Potencia', x.potencia ? Math.round(x.potencia) : '–')}${dato('Precisión', x.precision ? `${x.precision}%` : 'No falla')}${dato('PP', x.pp ? `${pp === undefined ? '' : `${pp}/`}${x.pp}` : '–')}${dato('Alcance', ALCANCE[x.alcance] || '–')}</div><p>${TXT[a] || (a === g.D.basico ? 'Sale solo cuando no quedan PP en los demás' : '')}</p>${mas}${efectos(g, a, q.nivel ? q : null)}</div>`;
}
// Daño que recibe de cada tipo
export function debilidades(g, tipos) {
  const G = {}; for (const t in g.D.tipos) { const m = g.M.mult(t, tipos); if (m !== 1) (G[m] ||= []).push(t); }
  return `<div class="wk">${[4, 2, .5, .25, 0].filter(m => G[m]).map(m => `<div class="${m > 1 ? 'dn' : 'up'}"><b>${signo(m)}</b><span>${G[m].map(t => `<i style="--c:${TC[t]}" title="${TN[t]}">${icon(t, '#fffaf0', 1.5)}</i>`).join('')}</span></div>`).join('')}</div>`;
}
// Barra partida en tramos, como la de experiencia
export const barra = (v, m, cls = '') => `<span class="br ${cls}"><i style="width:${Math.max(0, Math.min(100, v / m * 100))}%"></i></span>`;

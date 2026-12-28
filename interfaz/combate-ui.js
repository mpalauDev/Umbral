// Lo que se consulta en mitad de un combate: la ficha de una criatura del campo (estados, subidas y bajadas, datos) y cómo tienes mejorada una especie salvaje.
// Solo dibuja. Las reglas están en motor/ y el progreso de cada especie, en criaturas/progreso.js.
import { icon, TC, TN } from './icons.js';
import { arte, dibujoDe } from './menu-arte.js';
import { etapa, STATS } from '../motor/estadisticas.js';
import { TXT } from './ui.js';
const STAT = { vida: 'Vida', ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Atq. esp.', defensaEsp: 'Def. esp.', velocidad: 'Velocidad' };
const CIFRA = { ataque: 'atk', defensa: 'def', ataqueEsp: 'ate', defensaEsp: 'dfe', velocidad: 'vel' }, OTRAS = { precision: 'Precisión', evasion: 'Evasión' };
const pct = m => `${Math.abs(Math.round((m - 1) * 100))}%`, rondas = n => n === 1 ? 'queda 1 ronda' : `quedan ${n} rondas`;

// Qué hace un estado, dicho con sus propios números: vale también para los que trae un mod
export function queHace(d, M, c = null) {
  const T = [], K = d.modifiers || {}, num = v => v === undefined ? 1 : M.valor(c, v); if (d.tick) T.push('pierde vida cada ronda'); if (d.skip_chance) T.push(d.skip_chance >= 1 ? 'no puede moverse' : 'puede perder el turno'); if (d.self_hit) T.push('puede golpearse a sí misma'); if (d.redirects) T.push('atrae los ataques a un solo objetivo');
  for (const [k, n] of [['damage_dealt', 'daño que hace'], ['damage_taken', 'daño que recibe'], ['physical_dealt', 'daño físico que hace'], ['special_dealt', 'daño especial que hace'], ['physical_taken', 'daño físico que recibe'], ['special_taken', 'daño especial que recibe'], ['speed', 'velocidad'], ['accuracy', 'precisión'], ['evasion', 'evasión']]) { const v = num(K[k]); if (v && v !== 1) T.push(`${n} ${v > 1 ? '+' : '−'}${pct(v)}`); }
  for (const [t, v] of Object.entries(d.boosts || {})) if (v !== 1) T.push(`${(TN[t] || t).toLowerCase()} ${v > 1 ? '+' : '−'}${pct(v)}`); return T.join(', ');
}
const linea = (ic, color, nombre, texto, queda) => `<li><span>${icon(ic, color, 2)}</span><div><b style="color:${color}">${nombre}</b>${texto ? `<p>${texto}</p>` : ''}</div>${queda ? `<small>${queda}</small>` : ''}</li>`;

// Todo lo que lleva encima ahora mismo, bueno y malo
export function encima(g, b, u) {
  const { M, D } = g, c = u.c, L = [];
  for (const id of D.ordenEstados) if (M.estados.tiene(c, id)) { const d = M.estados.def(id); L.push(linea(d.display.icon || 'duda', d.display.color || '#d8c8e8', d.name, queHace(d, M, c), d.display.count === false ? '' : rondas(c.estados[id].rondas))); }
  if (c.muro) L.push(linea('escudo', '#c4c8dc', 'Muro', `Absorbe ${c.muro} de daño`, c.muroRondas ? rondas(c.muroRondas) : '')); if (c.esquiva) L.push(linea('ojo', '#b896f0', 'Esquiva', 'Hace fallar el próximo golpe')); if (c.contra) L.push(linea('sombra', '#b896f0', 'En guardia', 'Devuelve el próximo golpe'));
  if (c.espera > 0) L.push(linea(D.ataques[c.retardado]?.tipo || 'agua', '#58b4f8', D.ataques[c.retardado]?.nombre || 'Ataque', 'Está en camino', rondas(c.espera))); if (c.bloqueoRondas > 0 && c.bloqueo) L.push(linea('lento', '#ff9a8a', `${D.ataques[c.bloqueo]?.nombre || 'Un movimiento'} bloqueado`, 'No puede usarlo', rondas(c.bloqueoRondas)));
  return L.join('');
}
// Cuánto ha cambiado una característica respecto a su valor normal, en flechas: cada una es una etapa
const flechas = n => n ? `<span class="${n > 0 ? 'up' : 'dn'}">${(n > 0 ? '▲' : '▼').repeat(Math.min(6, Math.abs(n)))}</span>` : '';
function cifras(c, saber, tuya) {
  const fila = (k, n, base, ahora, et) => `<tr class="${ahora > base ? 'up' : ahora < base ? 'dn' : ''}"><th>${n}</th><td>${saber ? Math.round(ahora) : '?'}</td><td>${saber && Math.round(ahora) !== Math.round(base) ? `<s>${Math.round(base)}</s> ` : ''}${flechas(et)}</td>${tuya ? `<td class="tu">${Math.round(k === 'vida' ? tuya.vidaMax : tuya[CIFRA[k]])}</td>` : ''}</tr>`;
  const otras = Object.entries(OTRAS).filter(([k]) => c.etapas[k]).map(([k, n]) => `<tr class="${c.etapas[k] > 0 ? 'up' : 'dn'}"><th>${n}</th><td></td><td>${flechas(c.etapas[k])}</td>${tuya ? '<td></td>' : ''}</tr>`).join('');
  return `<table class="fst">${tuya ? '<tr class="hd"><th></th><td>Esta</td><td></td><td class="tu">Contigo</td></tr>' : ''}${fila('vida', STAT.vida, c.vidaMax, c.vidaMax, 0)}${STATS.filter(k => k !== 'vida').map(k => { const q = CIFRA[k], b = c.base[q]; return fila(k, STAT[k], b, c[q] * etapa(c, q), c.etapas[q] || 0); }).join('')}${otras}</table>`;
}
// Los cuatro huecos de movimientos, con los PP que quedan. Los vacíos se ven vacíos
export function huecos(g, c, { pp = true, saber = true } = {}) {
  const { D, M } = g, n = g.prog.K.partida.ataquesMax, L = c.ataques.filter(a => a !== D.basico);
  return `<div class="fmv">${Array.from({ length: Math.max(n, saber ? L.length : 0) }, (_, i) => { const id = L[i]; if (!saber) return '<div class="no">?</div>'; if (!id) return '<div class="no">Hueco libre</div>'; const a = D.ataques[id], t = a.tipo === 'propio' ? c.tipoGolpe : a.tipo; return `<div style="--c:${TC[t]}">${icon(t, TC[t], 2)}<b>${a.nombre}</b>${a.pp ? `<small>${pp ? `${M.ppQuedan(c, id)}/` : ''}${a.pp} PP</small>` : ''}<p>${TXT[id] || ''}</p></div>`; }).join('')}</div>`;
}

// Cuánto has mejorado una especie: null si no le has puesto nada
export function mejorada(g, id) {
  const P = g.prog, iv = STATS.reduce((s, k) => s + P.iv(id, k), 0), N = P.nodos(id).filter(n => n.caramelos && P.tiene(id, n.k)), nat = P.naturaleza(id), caramelos = P.caramelos(id);
  return iv || N.length || nat ? { iv, max: P.K.iv.max * STATS.length, ataques: N.filter(n => n.t === 'ataque'), habilidades: N.filter(n => n.t === 'habilidad'), nat, caramelos } : null;
}
function tuVersion(g, c) {
  const D = g.D, m = mejorada(g, c.id), hay = g.team.find(q => g.prog.base(q.id) === g.prog.base(c.id)), n = g.prog.caramelos(c.id);
  if (!g.tengo(c.id)) return '<section class="tuv"><h3>Tu versión</h3><p class="nt">Aún no la has capturado nunca. Captúrala para descubrir sus datos y poder mejorarla en el Refugio.</p></section>';
  const h = m?.habilidades.map(q => D.habilidades[q.id]?.nombre).filter(Boolean) || [], a = m?.ataques.map(q => `${D.ataques[q.id].nombre}${q.nivel > c.nivel ? ` (al nivel ${q.nivel})` : ''}`) || [];
  return `<section class="tuv"><h3>Tu versión${m ? '' : ': sin mejorar'}</h3>${m ? `<div class="ivb"><i style="width:${m.iv / m.max * 100}%"></i><span>${m.iv} de ${m.max} puntos de nacimiento</span></div>${a.length ? `<p><b>Movimientos:</b> ${a.join(', ')}</p>` : ''}${h.length ? `<p><b>Habilidades:</b> ${h.join(', ')}</p>` : ''}${m.nat ? `<p><b>Naturaleza elegida:</b> ${D.naturalezas[m.nat].nombre.toLowerCase()}</p>` : ''}` : '<p class="nt">Si la capturas será como cualquier otra de su especie.</p>'}<p>${icon('caramelo', '#ff9ac0', 2)}${n} ${n === 1 ? 'caramelo' : 'caramelos'} sin gastar${hay ? `. Ya llevas a ${hay.nombre} en el equipo` : ''}</p></section>`;
}

// Ficha completa de una criatura del campo o del equipo. u: { c, l } (l = 1, rival)
export function ficha(ui, b, u) {
  const g = ui.g, { D } = g, c = u.c, foe = u.l === 1, saber = !foe || g.tengo(c.id), salvaje = foe && !c.jefe && !c.entrenador, h = D.habilidades[c.habilidad], o = c.objeto && g.menu.def(c.objeto), E = encima(g, b, u), campo = Object.keys(b.field).filter(k => b.field[k] > 0);
  let tuya = null; if (salvaje && saber) tuya = g.mio(c.id, c.nivel, { naturaleza: c.naturaleza, marca: c.marca });
  return `<div class="cab" style="--c:${TC[c.tipos[0]]}"><img src="${ui.pt(c.id)}" alt=""><div><h2>${c.nombre}</h2><p>${c.tipos.map(t => `<span class="ty" style="--c:${TC[t]}">${icon(t, TC[t])}${TN[t]}</span>`).join('')} Nv ${c.nivel}</p><div class="hp"><u class="${c.vida / c.vidaMax < .25 ? 'lo' : c.vida / c.vidaMax < .5 ? 'md' : ''}" style="width:${c.vida / c.vidaMax * 100}%"></u><em>${c.vida}/${c.vidaMax}</em></div></div><button class="xx" data-cierra aria-label="Cerrar">×</button></div>
    <div class="cols"><div><h3>Ahora mismo</h3>${E || campo.length ? `<ul class="enc">${E}${campo.map(k => { const d = g.M.estados.def(k); return linea(d.display.icon || 'ojo', d.display.color || '#ffe08a', d.name, queHace(d, g.M) || 'Afecta a todo el campo', rondas(b.field[k])); }).join('')}</ul>` : '<p class="nt">Nada: ni estados ni protecciones.</p>'}
    <h3>Características</h3>${cifras(c, saber, tuya)}${saber ? '' : '<p class="nt">Verás sus números cuando captures una.</p>'}</div>
    <div><h3>Movimientos</h3>${huecos(g, c, { saber })}<h3>Habilidad</h3><p>${!saber ? '?' : h ? `<b>${h.nombre}</b> ${h.texto}` : 'Ninguna'}</p>${o && saber ? `<p>${arte(dibujoDe(o), 2)} <b>${o.nombre}</b> ${o.texto}</p>` : ''}${salvaje ? tuVersion(g, c) : ''}</div></div>`;
}

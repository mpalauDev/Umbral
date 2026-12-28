// Páginas de progreso del menú: el árbol de mejoras de una especie (Umbrario) y lo que va a aprender una criatura (Equipo).
// Solo dibuja; las reglas están en criaturas/progreso.js. M es el Menu, que presta sus piezas (spr, tipos, STAT...).
import { icon, TC } from './icons.js';
import { TXT } from './ui.js';
import { STATS } from '../criaturas/progreso.js';
const STAT = { vida: 'Vida', ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Atq. esp.', defensaEsp: 'Def. esp.', velocidad: 'Velocidad' };
const barra = (v, m) => `<span class="xb"><i style="width:${Math.min(100, v / m * 100)}%"></i></span>`;
const dulce = n => `${icon('caramelo', '#ff9ac0', 2)}${n}`;

// Caramelos de la especie sin gastar
export function cabecera(M, id) { const P = M.g.prog, n = P.caramelos(id); return `<div class="ne"><span class="pu ${P.alcanza(id) ? 'hay' : ''}">${dulce(n)} ${n === 1 ? 'caramelo' : 'caramelos'}</span><small>${M.g.veces(id) ? `Atrapada ${M.g.veces(id)} ${M.g.veces(id) === 1 ? 'vez' : 'veces'}` : 'Aún sin atrapar'}</small></div>`; }
// Árbol de una especie (de su familia: las evoluciones comparten progreso). En el Refugio se puede gastar; durante la partida solo se mira
export function arbol(M, id) {
  const { g } = M, P = g.prog, D = g.D, f = P.ficha(id), d = P.datos(id), N = P.nodos(id), hub = M.hub, q = D.criaturas[id], tuyo = n => P.tiene(id, n.k);
  const compra = (k, n, txt = '', aria = '') => { const no = P.falta(id, k); return `<button class="mj" data-a="nodo" data-v="${k}" ${!hub || no ? 'disabled' : ''} title="${no}" ${aria && `aria-label="${aria}"`}>${txt}${dulce(n)}</button>`; }, boton = n => tuyo(n) ? '<span class="se">Tuyo</span>' : compra(n.k, n.caramelos);
  const at = (a, nivel, ex, cls = '') => { const x = D.ataques[a], t = x.tipo === 'propio' ? q.tipoGolpe : x.tipo; return `<div class="nd ${cls}">${icon(t, TC[t], 2)}<div><b>${x.nombre}</b><p>${TXT[a] || ''}</p></div><small class="niv">${nivel <= 1 ? 'Desde el principio' : `Al nivel ${nivel}`}</small>${ex}</div>`; };
  const iv = STATS.map(s => { const v = P.iv(id, s), n = P.siguienteIv(id, s); return `<div class="ivn"><span>${STAT[s]}</span><em>IV ${v}</em>${barra(v, P.K.iv.max)}${n ? compra(n.k, n.caramelos, '+1 ', `Subir ${STAT[s]} a IV ${n.iv} por ${n.caramelos} ${n.caramelos === 1 ? 'caramelo' : 'caramelos'}`) : '<span class="se">Máximo</span>'}</div>`; }).join('');
  const elegible = (t, v, nombre, texto, mio, n) => { const on = mio && (t === 'naturaleza' ? P.naturaleza(id) : d[t]) === v; return `<div class="nd ${mio ? '' : 'lk'} ${on ? 'on' : ''}"><div><b>${nombre}</b><p>${texto}</p></div>${mio ? (hub ? `<button class="mj" data-a="elige" data-v="${t}:${v}">${on ? 'Quitar' : 'Poner'}</button>` : on ? '<span class="se">Puesta</span>' : '') : boton(n)}</div>`; };
  const nat = k => { const n = D.naturalezas[k]; return n.sube ? `<span class="up">+ ${STAT[n.sube]}</span> <span class="dn">− ${STAT[n.baja]}</span>` : 'Sin cambios'; }, hab = (h, mio, n) => elegible('habilidad', h, D.habilidades[h].nombre, D.habilidades[h].texto, mio, n);
  const evo = []; for (let k = id; D.criaturas[k].siguiente && evo.length < 9; k = D.criaturas[k].siguiente) { const e = D.criaturas[k].evolucion, s = D.criaturas[k].siguiente, visto = g.meta.seen.includes(s) || g.meta.seen.includes('m_' + s); evo.push(`<div class="evo">${M.spr(s, 1, visto ? '' : 'som')}<div><b>${visto ? D.criaturas[s].nombre : 'Aún sin descubrir'}</b><p>Evoluciona en la partida ${e.objeto ? 'con un objeto especial' : e.nivel ? `al llegar al nivel ${e.nivel}` : 'en circunstancias especiales'}</p></div></div>`); }
  const sec = (t, L) => L.length ? `<h3>${t}</h3>${L.join('')}` : '', de = t => N.filter(n => n.t === t);
  return `<p class="nt">En combate lleva ${P.K.partida.ataquesMax} movimientos como mucho, y usa ${D.ataques[D.basico].nombre} si se queda sin PP. ${hub ? 'Los que desbloquees aquí los aprende en la partida al llegar al nivel que dice cada uno.' : ''}</p>${sec('Movimientos', [...f.aprende.map(a => at(a.ataque, a.nivel, '<span class="se">De serie</span>')), ...de('ataque').map(n => at(n.id, n.nivel, boton(n), tuyo(n) ? '' : 'lk'))])}${sec('Evolución', evo)}
    <h3>Características de nacimiento</h3><div class="ivs">${iv}</div>
    ${sec('Habilidad', [...f.habilidades.map(h => hab(h, true)), ...de('habilidad').filter(n => !f.habilidades.includes(n.id)).map(n => hab(n.id, tuyo(n), n))])}
    <h3>Naturalezas: ${P.naturalezas(id).length} de ${Object.keys(D.naturalezas).length}</h3><p class="nt">${P.naturalezas(id).length ? 'Elige con cuál quieres que aparezca la próxima vez que lo encuentres salvaje. Sin elegir, sale al azar.' : 'Cada uno que captures desbloquea la suya al terminar la partida.'}</p>${P.naturalezas(id).map(n => elegible('naturaleza', n, D.naturalezas[n].nombre, nat(n), true)).join('')}
    ${hub ? (d.gasto ? `<button class="bt" data-a="reinicia">Recuperar ${d.gasto} ${d.gasto === 1 ? 'caramelo' : 'caramelos'}</button>` : '') : '<p class="nt pie">Los caramelos se gastan en el Refugio, entre partidas.</p>'}`;
}
// En la ficha del equipo: experiencia, habilidad y lo próximo que aprende
export function rumbo(M, c) {
  const { g } = M, P = g.prog, D = g.D, K = P.K.partida, sig = P.aprende(c.id, true).filter(a => a.nivel > c.nivel), e = D.criaturas[c.id].siguiente && P.ficha(c.id).evolucion, h = D.habilidades[c.habilidad], L = sig.map(a => [a.nivel, D.ataques[a.ataque].nombre]); if (e?.nivel) L.push([Math.max(e.nivel, c.nivel + 1), 'evoluciona']);
  return `<div class="ne"><b>Nv ${c.nivel}</b>${barra(c.exp || 0, K.expNivel)}<small>${Math.round(c.exp || 0)}/${K.expNivel}</small></div>${h ? `<p class="hb2"><b>${h.nombre}</b> ${h.texto}</p>` : ''}${L.length ? `<p class="hb2">${L.sort((a, b) => a[0] - b[0]).map(([n, t]) => `Nv ${n}: ${t}`).join(', ')}</p>` : ''}`;
}

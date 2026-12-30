// Equipo y mochila del menú de la partida. El equipo: seis placas y, de la elegida, su resumen por páginas. La mochila: bolsillos, lista de objetos y en quién usarlos.
// Solo dibuja; lo que se puede hacer está en menu.js y las reglas, en criaturas/ y roguelike/. M es el Menu.
import { MARCA, traje } from '../criaturas/trajes.js';
import { icon, TC } from './icons.js';
import { arte } from './menu-arte.js';
import { deQuien, lazoDice } from './ui.js';
import { STAT, cabeza, pestanas, hexagono, formaDe, fila, titulos, detalle, debilidades, barra } from './ficha-ui.js';
import { familia } from './umbrario.js';
import { cuando } from '../roguelike/regiones.js';
import { bolsilloDiscos } from './discos-ui.js';
import { clavesMochila, dibClave } from './claves-ui.js';

export const RESUMEN = [['info', 'Info', 'ojo'], ['cifras', 'Estadísticas', 'sube'], ['ataques', 'Movimientos', 'combate'], ['rasgos', 'Rasgos', 'reliquia'], ['futuro', 'Aprenderá', 'escalera']];

const tactil = () => matchMedia('(pointer:coarse)').matches;

// ---------- equipo
function placa(M, c, j, i) {
  const o = c.objeto && M.def(c.objeto), ko = c.vida <= 0; return `<button class="cr ${j === i ? 'on' : ''} ${ko ? 'ko' : ''}" data-a="equipo" data-v="${j}" style="--c:${TC[c.tipos[0]]}"><span class="sp2">${M.spr(traje(c), 1)}${o ? `<i class="ob2" title="Lleva ${o.nombre}">${arte(M.dib(o), 1.5)}</i>` : ''}</span><span class="in"><b>${deQuien(c)}${c.nombre}</b><small><em>Nv ${c.nivel}</em>${ko ? '<em class="deb">Debilitada</em>' : c.tipos.map(t => icon(t, TC[t], 1.5)).join('')}</small>${M.vida(c)}</span></button>`;
}
export function equipo(M) {
  const g = M.g, T = g.team, i = Math.min(M.sel.equipo, T.length - 1), c = T[i], K = g.cupo; M.sel.equipo = i;
  const libre = n => '<div class="cr no">Sitio libre</div>'.repeat(Math.max(0, n)), P = q => placa(M, q, T.indexOf(q), i), grupo = (t, L, n) => `<h3>${t}</h3><div class="eq">${L.map(P).join('')}${libre(n - L.length)}</div>`;
  const a = g.run.dos ? [0, 1].map(j => { const L = g.suyas(j); return grupo(`${deQuien({ j }, 1)} ${L[0].nombre} sale a combatir`, L, K); }).join('') : (L => grupo('Salen a combatir', L, 2) + grupo('En reserva', T.filter(q => !L.includes(q)), K - 2))(T.slice(0, 2).filter(q => q.vida > 0));
  if (!c) return [a, '<p class="vac">Todavía no llevas a nadie.</p>'];
  const O = T.map((q, j) => [q, j]).filter(([q, j]) => q.j === c.j && (i < 2 ? j > 1 : j < 2)), b = !O.length ? '' : g.battle ? '<p class="nt cb">En combate se cambia con el botón Criaturas.</p>' : `<div class="cb"><span>${icon('cambio', '#6b3a3a', 2)}${i < 2 ? `Cambiar a ${c.nombre} por` : `Sacar a ${c.nombre} en lugar de`}</span>${O.map(([q, j]) => `<button class="cj" data-a="cambia" data-v="${j}" style="--c:${TC[q.tipos[0]]}" aria-label="${q.nombre}"><span class="mini">${M.spr(traje(q), 1)}</span>${q.nombre}</button>`).join('')}</div>`;
  const ar = T.length > 1 && !g.battle ? `<p class="nt ar">${tactil() ? 'Mantén pulsada una criatura y arrástrala sobre otra' : 'Arrastra una criatura sobre otra'} para cambiarlas de sitio.</p>` : '';
  const lz = `<div class="lzs"><h3>Lazos del equipo</h3>${g.lazos().map(q => `<p>${icon(q.variado ? 'reliquia' : q.tipo, q.variado ? '#c8743c' : TC[q.tipo], 2)}${lazoDice(q)}</p>`).join('') || '<p>Lleva dos criaturas del mismo tipo, o cuatro sin repetir ninguno, y todo el equipo pegará más fuerte.</p>'}</div>`;
  const pie = `<div class="fp"><span class="nvl">${c.mote ? `${g.D.criaturas[c.id].nombre}, ` : ''}Nv ${c.nivel}</span>${M.vida(c)}</div>`, hoja = M.pagina, X = { info, cifras, ataques, rasgos, futuro }[hoja](M, c, i);
  return [`${a}${ar}${b}${lz}`, `${cabeza({ tipos: c.tipos, num: `N.º ${String(g.D.criaturas[c.id].orden).padStart(3, '0')}`, nombre: deQuien(c) + c.nombre, pie, dib: M.spr(traje(c), 2), paso: !M.movil && T.length > 1, volver: M.movil ? 'Equipo' : '' })}${pestanas('pagina', RESUMEN, hoja)}<div class="pgn" data-hoja="${hoja}">${X}</div>`];
}
const plana = N => !N?.sube || N.sube === N.baja;
function info(M, c, i) {
  const g = M.g, D = g.D, K = g.prog.K.partida, h = D.habilidades[c.habilidad], N = D.naturalezas?.[c.naturaleza], m = g.marcaDe(c.marca), o = c.objeto && M.def(c.objeto), hay = Object.keys(M.bolsa).find(id => M.def(id)?.equipa);
  const linea = (t, dib, nombre, texto, ex = '', st = '') => `<div class="ln" style="${st}"><small>${t}</small><span class="li">${dib}</span><div><b>${nombre}</b><p>${texto}</p></div>${ex}</div>`;
  return `${M.aviso ? `<p class="av">${M.aviso}</p>` : ''}<div class="exp"><span>Experiencia</span>${barra(c.exp || 0, K.expNivel, 'xp')}<b>${Math.round(c.exp || 0)}/${K.expNivel}</b></div>
    ${linea('Objeto', o ? arte(M.dib(o), 2) : '', o ? o.nombre : 'Ninguno', o ? o.texto : 'Puede llevar uno que la ayude en combate', g.battle ? '' : o ? `<button class="mj" data-a="quitar" data-v="${i}">Quitar</button>` : hay ? `<button class="mj" data-a="llevar" data-v="${hay}">Equipar</button>` : '')}
    ${linea('Habilidad', icon('luz', '#ffd45a', 2), h?.nombre || 'Ninguna', h?.texto || 'No tiene nada especial')}
    ${c.ivs ? linea('Naturaleza', icon('hoguera', '#ff9a54', 2), N?.nombre || 'Neutra', plana(N) ? 'No cambia sus estadísticas' : `<span class="up">▲ ${STAT[N.sube]}</span> <span class="dn">▼ ${STAT[N.baja]}</span>`) : ''}
    ${m ? linea('Marca', icon(m.icono, m.color, 2), m.nombre, m.texto) : ''}<h3>Daño que recibe</h3>${debilidades(g, c.tipos)}`;
}
function cifras(M, c) {
  const g = M.g, D = g.D, q = D.criaturas[c.id], N = D.naturalezas?.[c.naturaleza], f = plana(N), de = x => ({ vida: x.vidaMax, ataque: x.atk, defensa: x.defBase, ataqueEsp: x.ate, defensaEsp: x.dfe, velocidad: x.vel }), V = de(c), R = de(g.M.crear(c.id, c.nivel, {})), B = formaDe(D, q), max = g.prog.K.iv.max;
  const forma = Object.fromEntries(Object.keys(STAT).map(k => [k, B[k] * V[k] / (R[k] || 1)]));
  return `<div class="sx"><div>${hexagono(forma, { antes: B, valor: Object.fromEntries(Object.keys(V).map(k => [k, Math.round(V[k])])), sube: f ? '' : N.sube, baja: f ? '' : N.baja, color: TC[c.tipos[0]] })}</div><div class="sl2 dos">${Object.keys(STAT).map(k => { const v = c.ivs?.[k], n = Math.round(V[k] - R[k]); return `<div class="sr ${f ? '' : k === N.sube ? 'up' : k === N.baja ? 'dn' : ''}"><span>${STAT[k]}</span><b>${Math.round(V[k])}</b><em>${n ? `${n > 0 ? '+' : '−'}${Math.abs(n)}` : ''}</em></div>${v === undefined ? '' : `<div class="si2"><span>IV ${v}<small>/${max}</small></span>${barra(v, max, `iv ${v >= max ? 'lleno' : ''}`)}</div>`}`; }).join('')}</div></div>
    <p class="nt">La línea discontinua es una de su especie y su nivel sin mejoras. Lo de color es lo que la tuya le saca por sus IV, su naturaleza y tus mejoras.</p>`;
}
function ataques(M, c) {
  const g = M.g, D = g.D, max = g.prog.K.partida.ataquesMax, L = c.ataques.filter(a => a !== D.basico), s = L.includes(M.sel.mov) ? M.sel.mov : L[0]; M.sel.mov = s; const pp = a => D.ataques[a].pp ? g.M.ppQuedan(c, a) : undefined;
  return `${titulos(false)}<div class="mls gr">${L.map(a => fila(g, a, c, { pp: pp(a), on: a === s })).join('')}${'<div class="mf hue">Hueco libre</div>'.repeat(Math.max(0, max - L.length))}</div>${s ? detalle(g, s, c, pp(s)) : ''}${otros(M, c, s, L.length < max)}<p class="nt">Sin PP en ninguno, usa ${D.ataques[D.basico].nombre}. Los PP vuelven al cambiar de planta y al descansar.</p>`;
}
// Los que sabe y no lleva puestos: entran en lugar del marcado, o en un hueco libre
function otros(M, c, s, libre) {
  const g = M.g, O = g.prog.sabe(c); if (!O.length) return ''; const D = g.D;
  return `<h3>También sabe</h3><p class="nt">${g.battle ? 'En combate no se pueden cambiar.' : libre ? 'Tiene un hueco libre.' : `Entra en lugar de ${D.ataques[s].nombre}. Marca otro arriba para quitar ese.`}</p><div class="mls gr">${O.map(a => fila(g, a, c, { pp: D.ataques[a].pp ? c.guardados?.[a] ?? D.ataques[a].pp : undefined, ex: `<span class="ex"><button class="mj" data-a="ajusta" data-v="ataque:${a}" ${g.battle ? 'disabled' : ''}>Poner</button></span>` })).join('')}</div>`;
}
// Su habilidad y su naturaleza, y las que puedes ponerle en su lugar
function rasgos(M, c) {
  const g = M.g, D = g.D, H = g.prog.habDe(c), N = g.natuDe(c), nada = !!g.battle;
  const carta = (t, v, nombre, texto) => { const on = c[t] === v; return `<div class="rg ${on ? 'on' : ''}"><div><b>${nombre}</b><p>${texto}</p></div>${on ? '<em class="mx">Puesta</em>' : `<button class="mj" data-a="ajusta" data-v="${t}:${v}" ${nada ? 'disabled' : ''}>Poner</button>`}</div>`; };
  const color = !g.eligeTraje(c) ? '' : `<h3>Color</h3><div class="nts">${[[c.id, 'normal', 'Normal'], [c.id + MARCA, 'shiny', 'Shiny']].map(([k, v, n]) => { const on = traje(c) === k; return `<div class="rg trj ${on ? 'on' : ''}"><span class="mini">${M.spr(k, 1)}</span><div><b>${n}</b></div>${on ? '<em class="mx">Puesto</em>' : `<button class="mj" data-a="ajusta" data-v="traje:${v}" ${nada ? 'disabled' : ''}>Poner</button>`}</div>`; }).join('')}</div>`;
  return `${color}<h3>Habilidad</h3>${H.map(h => carta('habilidad', h, D.habilidades[h].nombre, D.habilidades[h].texto)).join('') || '<p class="nt">No tiene ninguna.</p>'}${H.length > 1 ? '' : '<p class="nt">Se desbloquean más en su ficha, con caramelos.</p>'}<h3>Naturaleza</h3><div class="nts">${N.map(n => { const q = D.naturalezas[n]; return carta('naturaleza', n, q.nombre, plana(q) ? 'Sin cambios' : `<span class="up">▲ ${STAT[q.sube]}</span> <span class="dn">▼ ${STAT[q.baja]}</span>`); }).join('')}</div><p class="nt">${nada ? 'En combate no se pueden cambiar.' : 'Cada una de su familia que captures trae una naturaleza, y te la quedas para siempre.'}</p>`;
}
function futuro(M, c) {
  const g = M.g, D = g.D, L = g.prog.aprende(c.id, true), s = L.some(a => a.ataque === M.sel.mov) ? M.sel.mov : (L.find(a => a.nivel > c.nivel) ?? L[0])?.ataque, sig = L.find(a => a.nivel > c.nivel)?.nivel, e = D.criaturas[c.id].evoluciones ?? []; M.sel.mov = s;
  const hora = r => cuando(D.regiones, r.condiciones.find(q => q.kind === 'phase')?.value), como = r => hora(r) ? `${como0(r)}, ${hora(r)}` : como0(r), como0 = r => { const n = r.condiciones.find(q => q.kind === 'level')?.value; return n ? `al llegar al nivel ${Math.max(n, c.nivel + 1)}` : r.condiciones.length ? `con ${D.objetos.find(o => o.id === r.condiciones.find(q => q.kind === 'item')?.value)?.nombre ?? 'un objeto especial'}` : 'en circunstancias especiales'; };
  return `${L.length ? `${titulos(true, ' ')}<div class="mls">${L.map(a => fila(g, a.ataque, c, { nivel: a.nivel, on: a.ataque === s, cls: a.nivel > c.nivel ? a.nivel === sig ? 'prx' : '' : c.ataques.includes(a.ataque) ? '' : 'lk', ex: `<span class="ex">${c.ataques.includes(a.ataque) ? icon('si', '#2e5c34', 2) : a.nivel > c.nivel ? a.nivel === sig ? '<em class="mx">Próximo</em>' : '' : '<em>Olvidado</em>'}</span>` })).join('')}</div>${detalle(g, s, c)}` : '<p class="vac">No aprende nada más.</p>'}${e.length ? `<h3>Evolución <small>${como(e[0])}</small></h3>${familia(M, c.id)}` : ''}`;
}

// ---------- mochila
export const BOLSILLOS = [['objetos', 'Objetos', 'unguento'], ['equipar', 'Para equipar', 'mejoras'], ['bolas', 'Bolas', 'bola_1'], ['discos', 'Discos', 'disco'], ['clave', 'Clave', 'bola_1']];
export function mochila(M) {
  const g = M.g, r = g.run, L = Object.keys(M.bolsa).map(id => M.def(id)).filter(o => o && M.quedan(o.id) > 0).sort((a, b) => g.D.objetos.indexOf(a) - g.D.objetos.indexOf(b)).map(o => ({ ...o, n: M.quedan(o.id) }));
  const B = { objetos: L.filter(o => !o.equipa), equipar: L.filter(o => o.equipa), bolas: g.D.bolas.filter((o, i) => !i || r.bolas[o.id] > 0).map(o => ({ ...o, n: r.bolas[o.id] || 0, texto: `${o.texto}. Se captura a uno por combate. Las más sencillas también abren los sellos de luz.` })), clave: [{ id: 'llave', nombre: 'Llave', n: r.llaves, texto: 'Abre los cofres de hierro y las cámaras selladas. Las sueltan los rivales de élite y algunas vasijas, y las venden en la tienda.' }, { id: 'ceniza', nombre: 'Ceniza', n: r.ceniza, texto: `Lo que recoges en esta partida. Al terminar se suma a lo que tienes guardado (${g.meta.ceniza}) y sirve para comprar mejoras permanentes.` }, ...clavesMochila(M)] };
  const k = M.bolsillo, H = B[k] ?? [], s = H.find(o => o.id === M.sel.mochila) || H[0]; if (k !== 'discos') M.sel.mochila = s?.id ?? null; const dib = (o, z) => o.ic ? dibClave(o, z) : o.id === 'llave' ? `<span class="art" style="--s:${z}">${icon('llave', '#ffd45a', z * 1.4)}</span>` : arte(M.dib(o), z);
  const vacio = { objetos: 'No llevas objetos. Mira en los cofres y rompe vasijas.', equipar: 'No llevas nada para equipar. Cada criatura puede llevar uno puesto.' }[k];
  const pes = `<div class="bks" role="tablist">${BOLSILLOS.map(([q, n, d]) => `<button role="tab" data-a="bolsillo" data-v="${q}" aria-selected="${q === k}" class="${q === k ? 'on' : ''}">${d === 'disco' ? `<span class="art">${icon('disco', '#8af0dc', 3)}</span>` : arte(d, 2)}<span>${n}</span></button>`).join('')}</div>`; if (k === 'discos') return bolsilloDiscos(M, pes);
  const a = `${pes}<div class="obs">${H.map(o => `<button class="oj ${o === s ? 'on' : ''}" data-a="mochila" data-v="${o.id}">${dib(o, 2)}<b${M.rareza(o) ? ` class="ojrz" style="--rz:${M.rareza(o).color}"` : ''}>${o.nombre}</b><i>${o.ic ? '' : `×${o.n}`}</i></button>`).join('') || `<p class="vac">${vacio}</p>`}</div>`;
  if (!s) return [a, ''];
  const def = M.def(s.id), rz = M.rareza(def), av = M.aviso ? `<p class="av">${M.aviso}</p>` : '', ico = `<div class="obd">${M.movil ? '<button class="vuelve" data-a="fuera">◀ Mochila</button>' : ''}<div class="vt">${dib(s, M.movil ? 5 : 7)}</div><div><h2>${s.nombre}</h2><small>${s.pie ?? `Tienes ${s.n}`}${rz ? ` <b class="rza" style="--rz:${rz.color}">${rz.nombre}</b> Sale el ${rz.prob.toLocaleString('es', { maximumFractionDigits: 1 })}% de las veces que toca equipable` : ''}</small><p>${s.texto}</p></div></div>`; if (!def) return [a, ico + av];
  if (def.mapa) { const no = M.pega(def, g.team[0]); return [a, `${ico}${av}<button class="bt" data-a="usar" data-v="0" ${no ? 'disabled' : ''}>${no || 'Desplegar'}</button>`]; }
  const todos = !!def.todos, nadie = todos && g.team.every(c => M.pega(def, c));
  const quien = g.team.map((c, i) => { const no = M.pega(def, c), n = g.D.naturalezas?.[c.naturaleza], t = todos ? 'div' : 'button'; return `<${t} class="us" ${todos ? '' : `data-a="usar" data-v="${i}" ${no ? 'disabled' : ''}`} style="--c:${TC[c.tipos[0]]}"><span class="mini">${M.spr(traje(c), 1)}</span><b>${deQuien(c)}${c.nombre}</b><span class="uv">${def.naturaleza ? n?.nombre || 'Neutra' : def.equipa ? c.objeto ? `Lleva ${M.def(c.objeto)?.nombre}` : 'No lleva nada' : M.vida(c)}</span>${todos ? '' : `<em>${no || (def.equipa ? c.objeto ? 'Cambiar' : 'Equipar' : 'Usar')}</em>`}</${t}>`; }).join('');
  return [a, `${ico}${av}${todos ? `<button class="bt" data-a="usar" data-v="0" ${nadie ? 'disabled' : ''}>${nadie ? 'No hace falta ahora' : 'Usar en todo el equipo'}</button>` : `<h3>${def.equipa ? '¿Quién lo lleva?' : '¿En quién?'}</h3>`}<div class="uss">${quien}</div>`];
}

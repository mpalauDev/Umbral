// El Umbrario: a la izquierda, el registro de especies con buscador y filtros; a la derecha, la ficha de la elegida, por páginas.
// Fuera de la partida, la misma ficha sirve para gastar caramelos. Solo dibuja; las reglas están en criaturas/progreso.js. M es el Menu.
import { oculta } from '../roguelike/regiones.js';
import { MARCA, vestida } from '../criaturas/trajes.js';
import { icon, TC, TN } from './icons.js';
import { DESC } from './ui.js';
import { STATS } from '../criaturas/progreso.js';
import { pesosDe, idZona, avanceDe, censoDe } from '../roguelike/zonas.js';
import { STAT, PUNTAS, cabeza, pestanas, dato, dulce, hexagono, formaDe, tope, fila, titulos, detalle, debilidades, barra } from './ficha-ui.js';

import { linaje, comparten } from './linaje-ui.js';

const RAR = { inicial: 'Inicial', comun: 'Común', rara: 'Rara', jefe: 'Jefe' };
const llano = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
export const PAGINAS = [['datos', 'Datos', 'ojo'], ['linaje', 'Linaje', 'elite'], ['stats', 'Estadísticas', 'sube'], ['movs', 'Movimientos', 'combate'], ['rasgos', 'Rasgos', 'reliquia']];
export const dexNuevo = () => ({ q: '', ver: 'todas', tipo: '', modo: 'lista', orden: 'num', abre: false });

// ---------- el registro
// Quién está en qué estado: 2 conseguida, 1 vista, 0 sin descubrir
const mia = (M, id) => vestida(id, M.g.prog.traje(id)); // con el color elegido para su familia
export function censo(M) {
  const g = M.g, D = g.D, seen = new Set(g.meta.seen), suyas = new Set([...g.team.map(c => g.prog.base(c.id)), ...(g.meta.starters || [])]), jefes = Object.keys(D.partidaDemo.jefes.lista), todas = Object.keys(D.criaturas).filter(i => D.criaturas[i].rareza !== 'jefe' && D.criaturas[i].sale !== 'nunca');
  const sabe = i => seen.has(i) || suyas.has(i) ? 2 : seen.has('m_' + i) ? 1 : 0; return { todas, jefes, esJefe: i => jefes.includes(i), ids: [...todas, ...jefes], sabe };
}
// Una forma alternativa lleva el número de su especie
const numero = q => String(q.orden).padStart(3, '0');
// Las que se ven con el filtro y el orden puestos
export function filtradas(M, C = censo(M)) {
  const { D, prog: P } = M.g, F = M.dex, q = llano(F.q.trim()), pasa = { todas: () => true, vistas: i => C.sabe(i) > 0, tengo: i => C.sabe(i) === 2, mejora: i => C.sabe(i) === 2 && !C.esJefe(i) && P.alcanza(i) }[F.ver];
  const L = C.ids.filter(i => pasa(i) && (!F.tipo || C.sabe(i) && D.criaturas[i].tipos.includes(F.tipo)) && (!q || C.sabe(i) && llano(D.criaturas[i].nombre).includes(q) || numero(D.criaturas[i]).includes(q)));
  return F.orden === 'num' ? L : L.sort((a, b) => !!C.sabe(b) - !!C.sabe(a) || D.criaturas[a].nombre.localeCompare(D.criaturas[b].nombre));
}
function filas(M, C, sel) {
  const g = M.g, D = g.D, P = g.prog, L = filtradas(M, C); if (!L.length) return '<p class="vac">No hay ninguna así.<br>Prueba con otro nombre o quita el filtro.</p>';
  return L.map(i => { const q = D.criaturas[i], s = C.sabe(i), n = s === 2 && !C.esJefe(i) ? P.caramelos(i) : 0; return `<button class="dr s${s} ${i === sel ? 'on' : ''}" data-a="umbrario" data-v="${i}" aria-label="${s ? q.nombre : 'Sin descubrir'}"><span class="mini">${M.spr(s === 2 ? mia(M, i) : i, s ? 1 : 0)}</span><small>${numero(q)}</small><b>${s ? q.nombre : '– – – –'}</b><span class="ts">${s ? q.tipos.map(t => icon(t, TC[t], 2)).join('') : ''}</span><span class="cr2 ${n && P.alcanza(i) ? 'hay' : ''}">${n ? dulce(n) : ''}</span><span class="bl">${s === 2 ? icon('bola', '#e0503e', 2) : ''}</span></button>`; }).join('');
}
// Solo la lista, sin tocar el buscador: al escribir no se pierde el foco
export function repasa(M) { const e = M.el.querySelector('.dxl'); if (e) { e.innerHTML = filas(M, censo(M), M.sel.umbrario); e.scrollTop = 0; } }
// Marca la elegida en la lista que ya está pintada
export function marca(M, id) {
  const e = M.el.querySelector('.dxl'); e.querySelector('.on')?.classList.remove('on'); const b = e.querySelector(`[data-v="${id}"]`); if (!b) return; b.classList.add('on'); if (M.movil) return;
  const y = b.offsetTop - e.offsetTop; if (y < e.scrollTop + 6) e.scrollTop = y - 6; else if (y + b.offsetHeight > e.scrollTop + e.clientHeight - 6) e.scrollTop = y + b.offsetHeight - e.clientHeight + 6;
}
export function registro(M, tab) {
  const g = M.g, C = censo(M), F = M.dex, v = C.ids.filter(i => C.sabe(i)).length, t = C.todas.filter(i => C.sabe(i) === 2), N = C.todas.length, veces = Object.values(g.meta.veces ?? {}).reduce((s, n) => s + n, 0);
  const cuenta = (k, n, txt, tit = '') => `<button data-a="ver" data-v="${k}" aria-pressed="${F.ver === k}" class="${F.ver === k ? 'on' : ''}" title="${tit}"><b>${n}</b><small>${txt}</small></button>`;
  return `${tab}<div class="dxc">${cuenta('todas', C.ids.length, 'Todas')}${cuenta('vistas', v, 'Vistas')}${cuenta('tengo', t.length, 'Conseguidas', `${veces} capturas en total`)}${cuenta('mejora', t.filter(i => g.prog.alcanza(i)).length, 'Por mejorar', 'Te llega para mejorarles algo')}<i style="width:${t.length / N * 100}%"></i></div>
    <div class="dxb"><label>${icon('lupa', '#6b3a3a', 2)}<input type="search" data-f="q" value="${esc(F.q)}" placeholder="${M.movil ? 'Buscar' : 'Nombre o número'}" aria-label="Buscar por nombre o número" autocomplete="off" spellcheck="false" maxlength="24"></label><button data-a="abretipos" aria-expanded="${F.abre}" class="${F.tipo ? 'on' : ''}" style="--c:${TC[F.tipo] || ''}" title="Filtrar por tipo">${F.tipo ? `${icon(F.tipo, '#fffaf0', 2)}${TN[F.tipo]}` : 'Tipo'}</button><button data-a="orden" title="Cambiar el orden">${F.orden === 'num' ? 'N.º' : 'A-Z'}</button><button data-a="modo" title="${F.modo === 'lista' ? 'Ver en cuadrícula' : 'Ver en lista'}" aria-label="${F.modo === 'lista' ? 'Ver en cuadrícula' : 'Ver en lista'}">${icon(F.modo === 'lista' ? 'rejilla' : 'lista', '#ffe2b0', 2)}</button></div>
    ${F.abre ? `<div class="dxt">${Object.keys(TN).filter(k => g.D.tipos[k]).map(k => `<button data-a="filtipo" data-v="${k}" class="${F.tipo === k ? 'on' : ''}" style="--c:${TC[k]}">${icon(k, '#fffaf0', 2)}${TN[k]}</button>`).join('')}<button data-a="filtipo" data-v="" class="qt">Todos los tipos</button></div>` : ''}<div class="dxl ${F.modo}">${filas(M, C, M.sel.umbrario)}</div>`;
}

// ---------- la ficha
// En qué plantas sale salvaje una especie, juntadas por mundo
function habitat(M, id) {
  const D = M.g.D, Z = M._zonas ??= (() => { const Q = censoDe(D.criaturas); return D.plantas.map((p, i) => ({ p, W: pesosDe(Q, p, idZona(p, i), D.captura, avanceDe(D.plantas, i)) })).filter(z => !oculta(D.regiones, D.plantas, z.p)); })();
  const T = {}; for (const { p, W } of Z) if (W[id]) (T[p.mundo] ||= []).push(p.nombre); const L = Object.entries(T); return L.length ? L.map(([m, n]) => `<p>${icon('bola', '#c8743c', 2)}<span><b>${D.mundos?.[m - 1]?.nombre ?? `Mundo ${m}`}</b> ${n.join(', ')}</span></p>`).join('') : '';
}
const comoPasa = r => comoPasa0(r) + (r.condiciones.some(c => c.kind === 'phase') ? ' y hora' : ''), comoPasa0 = r => { const n = r.condiciones.find(c => c.kind === 'level'); return n ? `Nv ${n.value}` : r.condiciones.length ? 'Objeto' : 'Especial'; };
// La familia entera, por generaciones. cap: hasta dónde se sabe
export function familia(M, id, C = censo(M)) {
  const D = M.g.D, G = [[{ id: D.criaturas[id].raiz ?? id }]], ya = new Set([G[0][0].id]); for (;;) { const s = G.at(-1).flatMap(({ id: k }) => (D.criaturas[k]?.evoluciones ?? []).filter(r => D.criaturas[r.a] && !ya.has(r.a) && ya.add(r.a)).map(r => ({ id: r.a, como: comoPasa(r) }))); if (!s.length || G.length > 8) break; G.push(s); }
  if (G.length < 2) return ''; return `<div class="fam">${G.map((L, i) => `${i ? '<i class="fl">▶</i>' : ''}<div class="gn ${L.length > 2 ? 'mu' : ''}">${L.map(({ id: k, como }) => { const s = C.sabe(k); return `<button data-a="umbrario" data-v="${k}" class="${k === id ? 'on' : ''}" style="--c:${TC[D.criaturas[k].tipos[0]]}"><span class="mini">${M.spr(s === 2 ? mia(M, k) : k, s ? 1 : 0, s ? '' : 'som')}</span><b>${s ? D.criaturas[k].nombre : '???'}</b>${como ? `<small>${como}</small>` : ''}</button>`; }).join('')}</div>`).join('')}</div>`;
}
const compra = (M, id, k, n, txt = '', aria = '') => { const no = M.g.prog.falta(id, k); return `<button class="mj" data-a="nodo" data-v="${k}" ${!M.hub || no ? 'disabled' : ''} title="${M.hub ? no : 'Se compra en el Refugio'}" ${aria && `aria-label="${aria}"`}>${txt}${dulce(n)}</button>`; };

export function entrada(M) {
  const g = M.g, D = g.D, P = g.prog, id = M.sel.umbrario, q = D.criaturas[id], C = censo(M), s = C.sabe(id), jefe = C.esJefe(id), sube = s === 2 && !jefe, todo = s === 2 || jefe && s, num = `N.º ${numero(q)}`, volver = M.movil ? 'Lista' : '';
  if (!s) return `${cabeza({ num, nombre: '– – – –', dib: M.spr(id, 2, 'som'), paso: !M.movil, volver })}<div class="tx1"><p>${jefe ? `${C.jefes.length > 1 ? 'Uno de los jefes' : 'El jefe'}. Aparecerá aquí cuando te espere al final de una partida.` : 'Aún no te la has cruzado. Aparecerá aquí cuando la veas en una sala.'}</p></div>${habitat(M, id) ? `<h3>Dónde buscarla</h3><div class="hab">${habitat(M, id)}</div>` : ''}${M.hub ? editar(id) : ''}`;
  const N = P.nodosDe(id), L = P.caramelos(id), libre = sube && P.desafios(id).some(d => d.hecho && !d.puesto) && P.desafios(id).filter(d => d.puesto).length < P.rango(id).huecos, llega = t => sube && M.hub && t !== 'datos' && (t === 'linaje' ? libre : t === 'stats' ? STATS.some(k => !P.falta(id, 'iv_' + k)) : N.some(n => n.t === (t === 'movs' ? 'ataque' : 'habilidad') && !P.falta(id, n.k))), hoja = todo && !(jefe && M.hoja === 'linaje') ? M.hoja : 'datos';
  const pie = `<div class="fp">${sube ? `<span class="dul ${M.hub && P.alcanza(id) ? 'hay' : ''}">${dulce(L)}</span>` : ''}<span class="eq2">${icon(s === 2 ? 'bola' : 'ojo', s === 2 ? '#ff7a62' : '#d8c8e8', 2)}${s === 2 ? jefe ? 'Tuya' : g.veces(id) ? `Capturada ${g.veces(id)} ${g.veces(id) === 1 ? 'vez' : 'veces'}` : 'Conseguida' : 'Solo vista'}</span></div>`;
  const cab = cabeza({ tipos: q.tipos, num, nombre: q.nombre, pie, dib: M.spr(s === 2 ? mia(M, id) : id, 2), paso: !M.movil, volver }), pes = pestanas('hoja', PAGINAS.map(([k, n, i]) => [k, n, i, llega(k)]), hoja, todo ? jefe ? ['linaje', 'rasgos'] : [] : ['linaje', 'stats', 'movs', 'rasgos']);
  return `${cab}${pes}<div class="pgn" data-hoja="${hoja}">${{ datos, stats, movs, rasgos, linaje: () => linaje(M, id, C.sabe) }[hoja](M, id, { q, C, todo, sube })}</div>`;
}
const editar = id => `<button class="lk2" data-a="editar" data-v="${id}">${icon('orden', '#6b3a3a', 1.5)}Editar ficha</button>`;
// Normal o shiny: con cuál salen las tuyas de esta familia. Se ve cuando te ha salido una
function colores(M, id) {
  const P = M.g.prog; if (!M.g.eligeTraje({ id })) return ''; const va = mia(M, id);
  return `<h3>Color</h3><div class="nts">${[[id, 'normal', 'Normal'], [id + MARCA, 'shiny', 'Shiny']].map(([k, v, n]) => `<div class="rg trj ${va === k ? 'on' : ''}"><span class="mini">${M.spr(k, 1)}</span><div><b>${n}</b></div>${va === k ? '<em class="mx">Puesto</em>' : `<button class="mj" data-a="traje" data-v="${v}">Poner</button>`}</div>`).join('')}</div><p class="nt">Te ha salido una shiny. El color que pongas es el que llevarán las próximas de su familia; también puedes cambiarlo al conseguirlas.</p>`;
}
function datos(M, id, { q, C, todo }) {
  const h = habitat(M, id), f = familia(M, id, C); return `<div class="tx1"><p>${todo ? DESC[id] || 'Nadie ha escrito nada sobre ella todavía.' : 'La has visto, pero no la conoces. Captúrala para apuntar su historia, sus estadísticas y sus movimientos.'}</p></div>
    ${colores(M, id)}${f ? `<h3>Evolución</h3>${f}` : ''}<h3>Daño que recibe</h3>${debilidades(M.g, q.tipos)}<h3>Dónde vive</h3><div class="hab"><p>${icon('reliquia', '#c8743c', 2)}<span><b>Rareza</b> ${RAR[q.rareza]?.toLowerCase() || 'desconocida'}</span></p>${h || `<p>${icon('bola', '#c8743c', 2)}<span>${q.previa ? 'No aparece salvaje: se consigue al evolucionar' : 'No aparece salvaje'}</span></p>`}</div>${M.hub ? editar(id) : ''}`;
}
function stats(M, id, { q, sube }) {
  const { g } = M, P = g.prog, total = PUNTAS.reduce((s, k) => s + q[k], 0), T = tope(g.D), ivs = PUNTAS.reduce((s, k) => s + P.iv(id, k), 0), max = P.K.iv.max, R = P.rango(id);
  const filaDe = k => { const v = P.iv(id, k), n = sube && P.siguienteIv(id, k); return `<div class="sr"><span>${STAT[k]}</span><b>${Math.round(q[k])}</b>${barra(q[k], T[k])}</div>${sube ? `<div class="si2"><span>IV ${v}<small>/${max}</small></span>${barra(v, max, 'iv')}${n && n.iv > R.iv ? `<em class="mx tp2" title="${P.falta(id, n.k)}">${icon('cerradura', '#7a5038', 1.5)}Tope ${R.iv}</em>` : n ? compra(M, id, n.k, n.caramelos, '+1 ', `Subir ${STAT[k]} a IV ${n.iv} por ${n.caramelos} ${n.caramelos === 1 ? 'caramelo' : 'caramelos'}`) : '<em class="mx">Máx.</em>'}</div>` : ''}`; };
  return `${sube ? comparten(M, id, censo(M).sabe) : ''}<div class="sx"><div>${hexagono(formaDe(g.D, q), { color: TC[q.tipos[0]] })}<div class="tot">${dato('Total', Math.round(total))}${sube ? dato('Potencial', `${ivs}/${max * 6}`) : ''}</div></div><div class="sl2 ${sube ? 'dos' : ''}">${['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'].map(filaDe).join('')}</div></div>${sube ? `<p class="nt">El IV es su potencial de nacimiento: cuanto más alto, más fuerte nace. ${M.hub ? 'Cada punto cuesta tantos caramelos como el IV al que llega.' : 'Se sube con caramelos en el Refugio.'}${R.sig ? ` Ahora llega hasta ${R.iv}: supera ${R.faltan} ${R.faltan === 1 ? 'desafío' : 'desafíos'} más de su linaje para llegar a ${R.sig.iv}.` : ''}</p>` : ''}${reinicia(M, id, sube)}`;
}
const reinicia = (M, id, sube) => { const n = sube && M.hub && M.g.prog.datos(id).gasto; return n ? `<button class="lk2" data-a="reinicia">${icon('cambio', '#6b3a3a', 1.5)}Recuperar ${n} ${n === 1 ? 'caramelo gastado' : 'caramelos gastados'}</button>` : ''; };
// Los que has elegido para que los lleve puestos al entrar en el equipo, con los de tus discos que puede aprender
function serie(M, id) {
  const P = M.g.prog, D = M.g.D, S = P.serie(id), max = P.K.partida.ataquesMax, E = P.extra(id).filter(a => !P.nodosDe(id).some(n => n.id === a.ataque) && !P.ficha(id).aprende.some(q => q.ataque === a.ataque)), aqui = P.puedeSaber(id);
  return `<h3>Movimientos de serie <small>${S.length} de ${max}</small></h3><p class="nt">${S.length ? `${S.map(a => `<b>${D.ataques[a]?.nombre ?? a}</b>${aqui.some(q => q.ataque === a) ? '' : ' (otra forma)'}`).join(', ')}. Los lleva puestos al entrar en el equipo, desde el nivel de cada uno.` : `Marca con la estrella hasta ${max}${M.hub ? '' : ' en el Refugio'} y los llevará puestos cada vez que entre en el equipo. Sin elegir, lleva los últimos que haya aprendido.`}</p>${E.length ? `<h3>Con tus discos</h3><div class="mls">${E.map(a => fila(M.g, a.ataque, D.criaturas[id], { nivel: a.nivel, on: a.ataque === M.sel.mov, ex: `<span class="ex">${estrella(M, id, a.ataque)}</span>` })).join('')}</div>` : ''}`;
}
const estrella = (M, id, a) => { const on = M.g.prog.serie(id).includes(a), n = M.g.D.ataques[a].nombre; return M.hub ? `<button class="mj ser ${on ? 'on' : ''}" data-a="serie" data-v="${a}" aria-pressed="${on}" aria-label="${on ? `Quitar ${n} de los de serie` : `Llevar ${n} de serie`}">${icon('estrella', on ? '#ffd45a' : '#7a5038', 2)}</button>` : on ? icon('estrella', '#c87a1c', 2) : ''; };
function movs(M, id, { q, sube }) {
  const { g } = M, P = g.prog, F = g.D.criaturas[id], comprados = P.nodosDe(id).filter(n => n.t === 'ataque' && !F.aprende.some(a => a.ataque === n.id));
  const L = [...F.aprende.map(a => ({ a: a.ataque, nivel: a.nivel })), ...comprados.map(n => ({ a: n.id, nivel: n.nivel, n }))].sort((a, b) => a.nivel - b.nivel), s = L.some(x => x.a === M.sel.mov) || sube && P.extra(id).some(x => x.ataque === M.sel.mov) ? M.sel.mov : L[0]?.a; M.sel.mov = s;
  if (!L.length) return '<p class="vac">No aprende ningún movimiento.</p>'; const ex = x => { if (!sube) return ''; const mio = !x.n || P.tiene(id, x.n.k); return `<span class="ex">${mio ? estrella(M, id, x.a) || icon('si', '#2e5c34', 2) : P.cerrado(id, x.n.k) ? `<i title="${P.falta(id, x.n.k)}">${icon('cerradura', '#7a5038', 2)}</i>` : compra(M, id, x.n.k, x.n.caramelos)}</span>`; }, z = sube && comprados.find(n => P.cerrado(id, n.k)), otras = sube ? P.nodos(id).filter(n => n.t === 'ataque' && !comprados.includes(n)).length : 0;
  return `${titulos(true, sube ? ' ' : '')}<div class="mls">${L.map(x => fila(g, x.a, q, { nivel: x.nivel, on: x.a === s, cls: x.n && !P.tiene(id, x.n.k) ? 'lk' : '', ex: ex(x) })).join('')}</div>${detalle(g, s, q)}${sube ? serie(M, id) : ''}<p class="nt">Los aprende en la partida al llegar a cada nivel. Lleva ${P.K.partida.ataquesMax} a la vez${comprados.length && sube ? M.hub ? '; los que tienen precio se desbloquean con caramelos' : '; los que tienen precio se desbloquean en el Refugio' : ''}.${z ? ` ${P.falta(id, z.k)} para abrir los del candado.` : ''}${otras && P.familia(id).length > 1 && F.evoluciones.length ? ` Sus evoluciones traen ${otras} más para desbloquear.` : ''}</p>`;
}
function rasgos(M, id) {
  const { g } = M, P = g.prog, D = g.D, F = P.ficha(id), hub = M.hub, tuyas = P.habilidades(id), H = [...F.habilidades.map(h => ({ h })), ...P.nodosDe(id).filter(n => n.t === 'habilidad' && !F.habilidades.includes(n.id)).map(n => ({ h: n.id, n }))], nat = P.naturalezas(id);
  const carta = (t, v, nombre, texto, mio, n) => { const on = mio && (t === 'naturaleza' ? P.naturaleza(id) : P.elegida(id)) === v; return `<div class="rg ${mio ? '' : 'lk'} ${on ? 'on' : ''}"><div><b>${nombre}</b><p>${texto}</p></div>${mio ? hub ? `<button class="mj" data-a="elige" data-v="${t}:${v}">${on ? 'Quitar' : 'Poner'}</button>` : on ? '<em class="mx">Puesta</em>' : '' : compra(M, id, n.k, n.caramelos)}</div>`; };
  const cambia = n => n.sube && n.sube !== n.baja ? `<span class="up">▲ ${STAT[n.sube]}</span> <span class="dn">▼ ${STAT[n.baja]}</span>` : 'Sin cambios';
  return `<h3>Habilidad</h3>${H.map(({ h, n }) => carta('habilidad', h, D.habilidades[h].nombre, D.habilidades[h].texto, tuyas.includes(h), n)).join('') || '<p class="nt">Esta especie no tiene.</p>'}<h3>Naturalezas <small>${nat.length} de ${Object.keys(D.naturalezas).length}</small></h3><p class="nt">${nat.length ? hub ? 'Elige con cuál quieres que aparezca y con cuál entra en el equipo. Dentro de la partida puedes cambiársela. Sin elegir, sale al azar.' : 'Se elige en el Refugio. Sin elegir, sale al azar.' : 'Tu inicial desbloquea la suya al salir de su cápsula, y cada una que captures, al terminar la partida.'}</p><div class="nts">${nat.map(n => carta('naturaleza', n, D.naturalezas[n].nombre, cambia(D.naturalezas[n]), true)).join('')}</div>${reinicia(M, id, true)}`;
}

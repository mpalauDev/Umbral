// Aprender un movimiento con los huecos llenos: a un lado, la criatura con todo lo suyo; al otro, el movimiento nuevo y los que ya sabe, para elegir cuál se va.
// Solo dibuja. Quién pregunta y qué pasa con la respuesta está en roguelike/crecer.js. De los que ya sabe solo se ven el nombre, el tipo y los PP: el resto sale al señalarlos.
import { traje } from '../criaturas/trajes.js';
import { icon, TC, TN } from './icons.js';
import { arte, dibujoDe, escena } from './menu-arte.js';
import { deQuien } from './ui.js';
import { STAT, barra, detalle, pil, tipoDe } from './ficha-ui.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), CIFRA = { vida: 'vidaMax', ataque: 'atk', defensa: 'defBase', ataqueEsp: 'ate', defensaEsp: 'dfe', velocidad: 'vel' };

// Con qué bola se atrapó: [dibujo, nombre, texto]. '' es que vino sin atraparla; sin apuntar, que la partida es de antes de guardarlo
function deBola(ui, c) {
  const o = c.bola && ui.g.bola(c.bola); if (o) return [ui.dibBola(o.id, 2), esc(o.nombre), esc(o.texto)];
  return [icon('bola', '#8a7a9a', 2), c.bola === '' ? 'Sin bola' : 'No se sabe', c.bola === '' ? 'Se unió a ti sin que la atraparas' : 'Ya estaba contigo antes de que se apuntara'];
}
// La criatura entera: estadísticas, habilidad, naturaleza, objeto, bola y marca
function datos(ui, c) {
  const g = ui.g, D = g.D, h = D.habilidades[c.habilidad], N = D.naturalezas?.[c.naturaleza], plana = !N?.sube || N.sube === N.baja, o = c.objeto && g.menu.def(c.objeto), m = g.marcaDe(c.marca), max = g.prog.K.iv.max;
  const linea = (t, dib, nombre, texto) => `<div class="apl"><i>${dib}</i><div><small>${t}</small><b>${nombre}</b><p>${texto}</p></div></div>`, [bd, bn, bt] = deBola(ui, c);
  return `<div class="aps">${Object.keys(STAT).map(k => { const f = plana ? '' : k === N.sube ? 'up' : k === N.baja ? 'dn' : '', v = c.ivs?.[k]; return `<div class="${f}"><small>${STAT[k]}${f ? f === 'up' ? ' ▲' : ' ▼' : ''}</small><b>${Math.round(c[CIFRA[k]])}</b>${v === undefined ? '' : `<em title="Puntos de nacimiento: ${v} de ${max}">IV ${v}</em>`}</div>`; }).join('')}</div>
    ${linea('Habilidad', icon('luz', '#ffd45a', 2), esc(h?.nombre || 'Ninguna'), esc(h?.texto || 'No tiene nada especial'))}
    ${linea('Naturaleza', icon('hoguera', '#ff9a54', 2), esc(N?.nombre || 'Neutra'), plana ? 'No cambia sus estadísticas' : `<span class="up">▲ ${STAT[N.sube]}</span> <span class="dn">▼ ${STAT[N.baja]}</span>`)}
    ${linea('Objeto', o ? arte(dibujoDe(o), 2) : icon('reliquia', '#8a7a9a', 2), esc(o ? o.nombre : 'Ninguno'), esc(o ? o.texto : 'No lleva nada equipado'))}
    ${linea('Atrapada con', bd, bn, bt)}${m ? linea('Marca', icon(m.icono, m.color, 2), esc(m.nombre), esc(m.texto)) : ''}`;
}
// data-v: la posición del que olvida; -1, ninguno
export function aprender(ui, c, id) {
  const g = ui.g, { D, M } = g, L = c.ataques.slice(1), q = D.criaturas[c.id], K = g.prog.K.partida, [a, b = a] = c.tipos, p = c.vida / c.vidaMax * 100, nombre = esc(c.nombre), exp = Math.round(c.exp || 0);
  return `<div class="fj apr apf">
    <header class="apc" style="--c:${TC[a]};background-image:url(${escena(TC[a], TC[b])})"><div><small>N.º ${String(q.orden).padStart(3, '0')}${c.mote ? `, ${esc(q.nombre)}` : ''}</small><h2>${deQuien(c)}${nombre}</h2><div class="pils">${c.tipos.map(pil).join('')}</div>
      <div class="apv"><b>Nv ${c.nivel}</b><span>Vida</span><span class="br ${p < 25 ? 'lo' : p < 50 ? 'md' : ''}"><i style="width:${p}%"></i></span><em>${c.vida}/${c.vidaMax}</em><span>Exp.</span>${barra(exp, K.expNivel, 'xp')}<em>${exp}/${K.expNivel}</em></div></div><div class="apd">${g.menu.spr(traje(c), 2)}</div></header>
    <section class="apt">${datos(ui, c)}</section>
    <section class="apm2"><h2>${nombre} quiere aprender <span>${esc(D.ataques[id].nombre)}</span></h2><div class="nue">${detalle(g, id, c)}</div>
      <p class="apq">Ya sabe ${L.length} movimientos. ¿Cuál olvida?</p><div class="olv">${L.map((m, i) => { const x = D.ataques[m], t = tipoDe(D, m, c); return `<button data-v="${i + 1}" data-k="${i + 1}" data-mov="${i}" style="--c:${TC[t]}"><i class="tq">${icon(t, '#fffaf0', 2.5)}</i><b><kbd>${i + 1}</kbd>${esc(x.nombre)}</b><span>${esc(TN[t])}</span><em>${x.pp ? `${M.ppQuedan(c, m)}/${x.pp}` : '–'} PP</em></button>`; }).join('')}</div>
      <div class="apx" aria-live="polite"></div><button class="lnk" data-v="-1" data-k="${L.length + 1}">No aprenderlo (${L.length + 1})</button></section></div>`;
}
// Señalar uno de los que sabe enseña todo lo suyo. Con el dedo no se puede señalar: el primer toque lo enseña y el segundo, o el botón, lo olvida
export function conectaAprender(e, ui, c) {
  const g = ui.g, x = e.querySelector('.apx'), B = [...e.querySelectorAll('[data-mov]')]; let visto = null, dedo = false;
  const nada = () => { visto = null; B.forEach(b => b.classList.remove('on')); x.innerHTML = `<p>${matchMedia('(hover:none)').matches ? 'Toca' : 'Señala'} uno para ver qué hace antes de decidir. El que olvide no se pierde: se le puede volver a poner desde Equipo.</p>`; };
  const ver = b => { if (visto === b) return; visto = b; B.forEach(o => o.classList.toggle('on', o === b)); const m = c.ataques[+b.dataset.mov + 1], a = g.D.ataques[m]; x.innerHTML = detalle(g, m, c, a.pp ? g.M.ppQuedan(c, m) : undefined) + (dedo ? `<button class="go">Olvidar ${esc(a.nombre)}</button>` : ''); const k = x.querySelector('.go'); if (k) { k.onclick = () => b.click(); x.scrollIntoView({ block: 'nearest' }); } };
  for (const b of B) {
    b.addEventListener('pointerdown', v => { dedo = v.pointerType === 'touch'; }); b.addEventListener('pointerenter', v => { if (v.pointerType !== 'touch') { dedo = false; ver(b); } }); b.addEventListener('focus', () => { if (!dedo) ver(b); }); b.addEventListener('mando', () => { dedo = false; ver(b); });
    b.addEventListener('click', v => { if (dedo && visto !== b) { v.stopImmediatePropagation(); ver(b); } }, true);
  }
  nada();
}

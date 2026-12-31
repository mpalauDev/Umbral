// Dos escenas de la partida: la ruleta que descubre lo que hay en la hierba alta y la entrega de una medalla. Los estilos, en escenas.css.
import { traje } from '../criaturas/trajes.js';
import { icon, TC, TN } from './icons.js';
import { cargada, fullPortrait } from '../criaturas/actor.js';
import { arte, hayArte } from './menu-arte.js';
import { snd } from '../audio/audio.js';
import { titilo } from '../audio/premios.js';

const RAREZA = { rara: 'Rara', jefe: 'Única' }, GIRO = 1500, SIGUE = 380, FIN = 1250; // milisegundos: lo que gira la primera, lo que tarda de más la segunda y lo que se queda al final
const quieto = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

// Medalla de un líder. Un mod puede traer su dibujo en iconos/<id del líder>.png
// dura: ganada también en Hardcore, negra y con el borde de oro
export const medalla = (l, s = 3, tuya = true, dura = false) => tuya && dura ? `<span class="mdl dura">${hayArte(l.id) ? arte(l.id, s) : icon(l.medalla.icono ?? l.tipo, '#ffd45a', s)}</span>` : tuya && hayArte(l.id) ? `<span class="mdl su">${arte(l.id, s)}</span>` : `<span class="mdl ${tuya ? '' : 'no'}" style="--c:${l.medalla.color}">${icon(l.medalla.icono ?? l.tipo, tuya ? '#fff8e8' : '#6a5a7a', s)}</span>`;

// L: [{ c: criatura, nueva, marca }]. suerte: fila de gimnasios.json. todas: ids que podrían haber salido, para las siluetas que pasan
export function ruleta(g, L, suerte, todas) {
  const D = g.D, P = todas.filter(cargada), sil = id => `<img src="${fullPortrait(id)}" alt="">`, N = 14, azar = () => P[Math.random() * P.length | 0];
  const tira = q => { const ids = Array.from({ length: N }, () => azar() ?? q.c.id); return ids.map(sil).join('') + sil(q.c.id); }; // si es shiny no se dice: se ve al salir
  const e = document.createElement('div'); e.className = 'rul'; e.innerHTML = `<div class="rt"></div><div class="rv">${L.map((q, i) => { const c = D.criaturas[q.c.id]; return `<figure style="--c:${TC[c.tipos[0]]};--t:${GIRO + i * SIGUE}ms;--n:${N}"><div class="vn"><div class="ti">${tira(q)}</div></div><figcaption><b>${c.nombre}</b><span>${c.tipos.map(t => `<i style="--c:${TC[t]}">${icon(t, TC[t])}${TN[t]}</i>`).join('')}</span><em>${[q.nueva ? '<u class="nv">¡Nueva!</u>' : '', traje(q.c) === q.c.id ? '' : '<u class="bri">Algo brilla…</u>', RAREZA[c.rareza] ? `<u>${RAREZA[c.rareza]}</u>` : '', q.marca ? `<u style="--c:${q.marca.color}">${q.marca.nombre}</u>` : ''].join('')}</em></figcaption></figure>`; }).join('')}</div>`;
  document.body.append(e); const F = [...e.querySelectorAll('figure')], ts = []; let listo = false, ya = false;
  return new Promise(ok => {
    const luego = (f, ms) => ts.push(setTimeout(f, ms)), cierra = () => { if (ya) return; ya = true; ts.forEach(clearTimeout); if (g.ui.key === tecla) g.ui.key = null; e.classList.add('out'); setTimeout(() => e.remove(), 200); ok(); };
    const para = i => { const f = F[i]; if (f.classList.contains('ya')) return; f.classList.add('ya'); snd(L[i].nueva || L[i].marca ? 'reliquia' : 'invocar', { gain: .7 }); if (traje(L[i].c) !== L[i].c.id) titilo(); g.gfx.shake = .12; if (i === F.length - 1) { listo = true; luego(cierra, FIN); } };
    // Se cuenta que hay algo raro cuando la primera está a punto de parar
    const anuncia = () => { if (!suerte.titulo || e.classList.contains('raro')) return; e.classList.add('raro'); e.style.setProperty('--c', suerte.color); e.firstChild.textContent = suerte.titulo; snd('potenciar', { gain: .8 }); };
    const corta = () => { if (listo) return cierra(); anuncia(); e.classList.add('ra'); F.forEach((_, i) => para(i)); }, t0 = performance.now(), tecla = () => { if (performance.now() - t0 > 300) corta(); };
    g.ui.key = tecla; e.addEventListener('pointerdown', tecla); if (quieto()) { anuncia(); return F.forEach((_, i) => para(i)); }
    requestAnimationFrame(() => requestAnimationFrame(() => e.classList.add('va'))); for (let k = 0, t = 0; t < GIRO; k++) { luego(() => snd('ui_mover', { gain: .5 }), t); t += 45 + k * k * 1.6; }
    luego(anuncia, GIRO * .62); F.forEach((_, i) => luego(() => para(i), GIRO + i * SIGUE + 60));
  });
}

// l: líder. nueva: es la primera vez. don: habilidad que enseña, si la enseña. ceniza: lo que da si no
export function entregaMedalla(g, l, { nueva, don, ceniza, veces, dura = false }) {
  const T = g.T[l.id]; return g.ui.modal(`<div class="mde">${medalla(l, 6, true, dura)}</div><h2>${nueva ? l.medalla.nombre : `${l.medalla.nombre}, otra vez`}</h2><p>${dura === 'nueva' ? `${T.nombre} se quita la suya, negra y dorada, y te la da. Solo la llevan quienes llegan aquí en Hardcore.` : nueva ? `${T.nombre} te la prende en el abrigo.` : `Ya la has ganado ${veces} veces. ${T.nombre} te la cambia por ceniza.`}</p>${don ? `<div class="cards"><div class="card">${icon(don.icono, '#ffd45a', 4)}<b>${don.nombre}</b><span>${don.texto}</span></div></div><p>Es un objeto clave. Lo llevas siempre contigo, en todas las partidas.</p>` : `<p class="lo">+${ceniza} de ceniza</p>`}<button class="go" data-v="ok" data-k="1" data-enter>Seguir</button>`, 0, 'mda');
}

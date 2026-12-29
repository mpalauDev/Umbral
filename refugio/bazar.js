// La pantalla del Bazar: discos, piedras y cristales, que se pagan con la ceniza guardada y son para siempre. Las reglas, en roguelike/bazar.js; qué hay y cuánto cuesta, en roguelike/bazar.json; estilos, en refugio/bazar.css
import { icon, TC, TN } from '../interfaz/icons.js';
import { necesita } from '../criaturas/actor.js';
import { snd } from '../audio/audio.js';
import { articulos, compra, vale } from '../roguelike/bazar.js';
import { compatible } from '../roguelike/discos.js';

const STAT = { ataque: 'Ataque', defensa: 'Defensa', ataqueEsp: 'Ataque esp.', defensaEsp: 'Defensa esp.', velocidad: 'Velocidad' };
export const dibujoPieza = (g, a, s = 3) => `<span class="pz">${icon(a.icono, a.color, s)}${a.criatura ? `<img src="${g.ui.pt(a.criatura)}" alt="">` : a.tipo && a.clase !== 'cristal' ? `<span class="tp">${icon(a.tipo, '#fff8ec', s / 2.5)}</span>` : ''}</span>`;
/** Abre la tienda. alPagar() se llama tras cada compra, ya guardada. Acaba al salir. */
export async function verBazar(g, alPagar) {
  const D = g.D, B = D.bazar, m = g.meta, dedo = matchMedia('(pointer:coarse)').matches; await necesita(B.lista.filter(p => p.criatura && vale(D, p)).map(p => p.criatura));
  const S = B.secciones.filter(s => articulos(D, m, s).length); let sec = S[0], sel = null; if (!sec) return;
  return new Promise(res => {
    const e = document.createElement('div'); e.className = 'modal baz'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', B.nombre);
    e.innerHTML = `<div class="in"><header><div><h2>${B.nombre}</h2><p>${B.saludo}</p></div><span class="cz">${icon('ceniza', '#ffc94a', 3)}<b></b></span></header><div class="vtb" role="tablist"></div><div class="bzc"><div class="bzl"></div><footer></footer></div><button class="lnk sal">Volver${dedo ? '' : ' (Esc)'}</button></div>`;
    document.body.append(e); g.ui.hasModal = true; const $ = s => e.querySelector(s), lista = () => articulos(D, m, sec);
    const detalle = a => {
      if (a.clase === 'disco') { const q = D.ataques[a.id], n = Object.keys(D.criaturas).filter(i => compatible(D, i, a)).length; return `<p class="dts">${icon(a.tipo, a.color, 2)}${TN[a.tipo]}${q.potencia ? `<span>Potencia <b>${Math.round(q.potencia)}</b></span>` : '<span>De estado</span>'}${q.pp ? `<span><b>${q.pp}</b> PP</span>` : ''}</p>${q.texto ? `<p>${q.texto}</p>` : ''}<p class="nt2">Lo aprenden ${n} criaturas. ${a.texto}.</p>`; }
      const k = D.claves.lista.find(q => q.id === a.para), sube = Object.entries(a.mejora ?? {}).filter(([s]) => STAT[s]).map(([s, v]) => `<span class="${v < 1 ? 'dn' : 'up'}">${STAT[s]} <b>${v < 1 ? '−' : '+'}${Math.round(Math.abs(v - 1) * 100)}%</b></span>`).join(''), h = a.habilidad && D.habilidades[a.habilidad];
      return `<p>${a.texto}.</p>${sube ? `<p class="dts">${sube}</p>` : ''}${a.tipos?.length ? `<p class="dts">${a.tipos.map(t => `${icon(t, TC[t], 2)}${TN[t]}`).join(' ')}</p>` : ''}${h ? `<p><b>${h.nombre}.</b> ${h.texto}</p>` : ''}${k?.clase === 'unico' ? `<p class="dts"><span class="up">Daño <b>×${String(k.dano).replace('.', ',')}</b></span></p>` : ''}`;
    };
    const pinta = () => {
      const L = lista(); if (!L.some(a => a.id === sel)) sel = (L.find(a => !a.tuyo && !a.falta && a.precio <= m.ceniza) ?? L.find(a => !a.tuyo) ?? L[0]).id; const s = L.find(a => a.id === sel), arriba = $('.bzl').scrollTop, falta = s.precio - m.ceniza;
      $('.cz b').textContent = m.ceniza; $('.vtb').innerHTML = S.map((q, i) => { const A = articulos(D, m, q); return `<button role="tab" data-s="${i}" aria-selected="${q === sec}">${q.nombre}<small>${A.filter(a => a.tuyo).length} de ${A.length}</small></button>`; }).join('');
      $('.bzl').innerHTML = L.map(a => `<button data-id="${a.id}" class="${a === s ? 'on' : ''} ${a.tuyo ? 'mio' : a.falta ? 'lk' : a.precio > m.ceniza ? 'ca' : ''}" style="--c:${a.color}" aria-pressed="${a === s}">${dibujoPieza(g, a, 3)}<b>${a.nombre}</b><i>${a.tuyo ? icon('si', '#9cf07c', 2) : a.falta ? icon('cerradura', '#a08cb4', 2) : `${icon('ceniza', '#ffc94a', 1.5)}${a.precio}`}</i></button>`).join(''); $('.bzl').scrollTop = arriba;
      $('footer').style.setProperty('--c', s.color); $('footer').innerHTML = `<div class="bzd">${dibujoPieza(g, s, 6)}<h3>${s.nombre}</h3></div><div class="tx">${detalle(s)}</div><button class="go" ${s.tuyo || s.falta || falta > 0 ? 'disabled' : ''}>${s.tuyo ? 'Ya es tuyo' : s.falta || (falta > 0 ? `Te falta${falta === 1 ? '' : 'n'} ${falta} de ceniza` : `Comprar ${icon('ceniza', '#7a3a12', 2)}${s.precio}`)}</button>`;
      $('footer .go').onclick = paga;
    };
    const elige = id => { if (id === sel) return; sel = id; snd('ui_mover'); pinta(); $('.bzl .on')?.scrollIntoView({ block: 'nearest' }); }, cambia = q => { if (!q || q === sec) return; sec = q; sel = null; snd('ui_mover', { rate: .8 }); pinta(); $('.bzl').scrollTop = 0; };
    const paga = () => { const a = lista().find(q => q.id === sel); if (!compra(D, m, a)) return snd('ui_error'); g.save(); alPagar?.(); snd('mejora'); pinta(); const d = $('.bzd'); d.classList.add('ya'); };
    const sal = () => { g.ui.key = null; g.ui.hasModal = false; snd('ui_cancelar'); e.classList.add('out'); setTimeout(() => e.remove(), 180); res(); };
    e.addEventListener('click', v => { const b = v.target.closest('[data-id],[data-s]'); if (b) b.dataset.id ? elige(b.dataset.id) : cambia(S[+b.dataset.s]); }); $('.sal').onclick = sal;
    const mueve = d => { const L = lista(), i = L.findIndex(a => a.id === sel); elige(L[Math.max(0, Math.min(L.length - 1, i + d))].id); }, ancho = () => getComputedStyle($('.bzl')).gridTemplateColumns.split(' ').length;
    g.ui.key = k => { const n = S.indexOf(sec); if (k === 'Escape') sal(); else if (k === 'ArrowRight' || k === 'd') mueve(1); else if (k === 'ArrowLeft' || k === 'a') mueve(-1); else if (k === 'ArrowDown' || k === 's') mueve(ancho()); else if (k === 'ArrowUp' || k === 'w') mueve(-ancho()); else if (k === 'q' || k === 'e') cambia(S[(n + (k === 'e' ? 1 : S.length - 1)) % S.length]); else if (S[+k - 1]) cambia(S[+k - 1]); else if (k === 'Enter' || k === ' ') paga(); };
    pinta();
  });
}

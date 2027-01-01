// Un entrenador vencido te entrega algo: el dibujo va de su mano a la tuya y un letrero dice qué es. No se pulsa nada y el letrero se va solo. Estilos, en entrega.css.
import { pon, quieto, espera } from './festejos.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), VUELO = 620, DURA = 3400;
// de: quién lo da; desde: punto de la sala de donde sale; dib: su dibujo, en HTML. Termina cuando te llega; el letrero se queda un rato más, ya jugando
export async function entrega(g, { de, desde, dib, nombre, texto, color }) {
  if (!quieto()) {
    const [x, y] = g.gfx.project(desde), [hx, hy] = g.gfx.project(g.hero.position.clone().setY(1)), v = pon('entv', `<i>${dib}</i>`);
    for (const [k, n] of [['--x', x], ['--y', y], ['--hx', hx], ['--hy', hy]]) v.style.setProperty(k, n + 'px'); v.style.setProperty('--c', color); v.style.setProperty('--t', VUELO + 'ms');
    g.ui.root.append(v); await espera(VUELO); v.remove();
  }
  document.querySelector('.ent')?.remove(); const e = pon('ent', `<i>${dib}</i><div><small>${esc(de)} te entrega</small><b>${esc(nombre)}</b><span>${esc(texto)}</span></div>`); e.setAttribute('role', 'status'); e.style.setProperty('--c', color);
  g.ui.root.append(e); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 400); }, DURA);
}

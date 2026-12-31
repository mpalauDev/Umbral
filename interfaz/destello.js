// El cartel de encontrarse una criatura shiny: rayos de colores detrás de ella, «¡SHINY!» letra a letra y confeti de estrellas. Lo que pasa en la sala (luz, cámara y chispas), en roguelike/shiny.js.
// Estilos, en festejos.css; sonidos, en audio/premios.js. Con «menos movimiento» del sistema sale el cartel quieto.
import { pon, quieto, confeti, particula, PX } from './festejos.js';

export const IRIS = ['#ff6b8a', '#ffb347', '#ffe95c', '#7cf08c', '#5cd8ff', '#b48cff', '#ff9ad8'];
// Estrellas de cuatro puntas que salen de [x, y] (o caen de arriba, con lluvia), giran de color y parpadean
export function estrellas(x, y, n, lluvia) {
  if (quieto()) return; for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, v = 50 + Math.random() * 210, q = lluvia ? { x: Math.random() * innerWidth / PX, y: -8 - Math.random() * 50, vx: 0, vy: 34 + Math.random() * 46 } : { x: x / PX, y: y / PX, vx: Math.cos(a) * v, vy: Math.sin(a) * v }, vida = (lluvia ? 2.4 : 1) + Math.random() * .9, r = 2 + (Math.random() * 3 | 0), k = Math.random() * 7; let t = 0;
    particula((dt, cx) => {
      t += dt; const f = Math.exp(-(lluvia ? 0 : 2.6) * dt); q.vx *= f; q.vy = q.vy * f + (lluvia ? 0 : 26 * dt); q.x += q.vx * dt; q.y += q.vy * dt; if (t > vida || q.y > innerHeight / PX) return false;
      const s = Math.max(0, Math.round(r * (.55 + .45 * Math.sin(t * 9 + k)) * Math.min(1, (vida - t) * 3))), X = q.x | 0, Y = q.y | 0; cx.fillStyle = IRIS[(t * 5 + k | 0) % 7]; cx.fillRect(X - s, Y, s * 2 + 1, 1); cx.fillRect(X, Y - s, 1, s * 2 + 1); cx.fillStyle = '#ffffff'; cx.fillRect(X, Y, 1, 1); return true;
    });
  }
}
// donde: [x, y] en la pantalla, de donde salen los rayos. nombre: ya sin nada que escapar. nota: lo que se desbloquea, o vacío. Devuelve cómo quitarlo
export function cartelShiny([x, y], nombre, nota) {
  document.querySelector('.shy')?.remove();
  const e = pon('shy', `<div class="ry"></div><i class="on"></i><i class="on b"></i><i class="on c"></i><div class="ct"><h2 aria-label="¡Shiny!">${[...'¡SHINY!'].map((l, i) => `<span aria-hidden="true" style="--i:${i}">${l}</span>`).join('')}</h2><b>${nombre}</b></div>${nota ? `<p>${nota}</p>` : ''}`);
  e.setAttribute('role', 'status'); e.style.setProperty('--x', `${x}px`); e.style.setProperty('--y', `${y}px`); document.body.append(e); estrellas(x, y, 70); confeti(x, y, 90, IRIS, { fuerza: 1.5 });
  const T = [setTimeout(() => estrellas(x, y, 34), 420), setTimeout(() => estrellas(0, 0, 40, true), 500)];
  return () => { T.forEach(clearTimeout); e.classList.add('out'); setTimeout(() => e.remove(), 300); };
}

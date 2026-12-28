// Sonidos de los premios (monedas, experiencia, niveles y capturas). Se sintetizan al momento, sobre el mismo audio y con los volúmenes de Ajustes.
import { volumen, callado } from './audio.js';

const PENTA = [0, 2, 4, 7, 9], sube = (f, i) => f * 2 ** ((PENTA[i % 5] + 12 * Math.floor(i / 5)) / 12);
let bus, de;
// Salida común: un compresor evita que muchas monedas juntas saturen
function salida() {
  const c = window.UmbralAudio?.context; if (!c || c.state !== 'running' || callado()) return null;
  if (de !== c) { de = c; bus = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -14; k.ratio.value = 8; bus.connect(k).connect(c.destination); }
  bus.gain.value = (volumen('master') ?? 1) * (volumen('sfx') ?? 1); return c;
}
// Una nota: f, frecuencia; t, cuándo; d, cuánto dura; hasta, frecuencia a la que resbala
function nota(f, t, d, { g = .1, tipo = 'square', hasta, ataque = .004 } = {}) {
  const c = salida(); if (!c) return; const o = c.createOscillator(), v = c.createGain(), T = c.currentTime + t;
  o.type = tipo; o.frequency.setValueAtTime(f, T); if (hasta) o.frequency.exponentialRampToValueAtTime(hasta, T + d);
  v.gain.setValueAtTime(.0001, T); v.gain.exponentialRampToValueAtTime(g, T + ataque); v.gain.exponentialRampToValueAtTime(.0001, T + d);
  o.connect(v).connect(bus); o.start(T); o.stop(T + d + .02);
}
const metal = (f, t, g) => { for (const [k, d, q] of [[1, .22, 1], [2.76, .13, .55], [5.4, .06, .3]]) nota(Math.min(15000, f * k), t, d, { g: g * q, tipo: 'sine', ataque: .002 }); };

// Una moneda que cae en la bolsa. i: cuántas van; cada una suena algo más aguda
export const moneda = i => { metal(sube(1250, Math.min(i, 11)) * (.985 + Math.random() * .03), 0, .13); };
// La cuenta cerrada: puñado de monedas y acorde
export const caja = () => { for (let i = 0; i < 6; i++) metal(1900 + Math.random() * 1500, i * .035, .08); [784, 988, 1175, 1568].forEach((f, i) => nota(f, .05 + i * .03, .5, { g: .05, tipo: 'triangle' })); };
// La barra de experiencia: k, lo llena que está, de 0 a 1
export const tic = k => nota(330 * 2 ** (k * 1.5), 0, .05, { g: .035 });
// Subida de nivel. i: puesto de la criatura; las siguientes responden más arriba
export const nivel = (i = 0) => { const b = sube(523, Math.min(i, 5)); [1, 1.26, 1.5, 2].forEach((k, j) => nota(b * k, j * .065, j === 3 ? .5 : .1, { g: .07 })); nota(b, .195, .5, { g: .09, tipo: 'triangle' }); nota(b * 4, .22, .35, { g: .025, tipo: 'sine' }); };
// La bola se cierra: golpe seco y destello
export const cierre = () => { nota(190, 0, .09, { g: .22, hasta: 70 }); metal(2300, .02, .12); [659, 831, 988, 1319, 1661].forEach((f, i) => nota(f, .12 + i * .05, .16, { g: .05 })); };
// Antes de abrirse: d segundos de tensión que sube y se acelera
export const redoble = d => { nota(110, 0, d, { g: .08, tipo: 'sawtooth', hasta: 880, ataque: d * .8 }); for (let t = 0, p = .13; t < d; t += p, p = Math.max(.035, p * .86)) nota(150 + 260 * t / d, t, .05, { g: .12, hasta: 80 }); };
// Aparece la criatura: golpe grave y fanfarria. gala: es nueva o rara, y remata más arriba
export const fanfarria = gala => {
  nota(140, 0, .5, { g: .3, tipo: 'sine', hasta: 38 });
  const L = [[587, 0, .12], [587, .13, .08], [587, .22, .08], [784, .31, .2], [740, .52, .12], [784, .65, .12], [988, .78, gala ? .2 : .75]]; if (gala) L.push([1175, .99, .14], [1568, 1.14, .9]);
  for (const [f, t, d] of L) { nota(f, t, d + .05, { g: .085 }); nota(f * .75, t, d + .05, { g: .04 }); nota(f / 2, t, d + .05, { g: .1, tipo: 'triangle' }); }
  for (let i = 0; i < (gala ? 16 : 8); i++) nota(sube(1568, i % 10), .8 + i * .055, .12, { g: .018, tipo: 'sine' });
};

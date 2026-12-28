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

// ---------- la muerte
// Soplo de ruido filtrado: d, cuánto dura; de y a, por dónde pasa el filtro
function aire(t, d, g, de, a) {
  const c = salida(); if (!c) return; const T = c.currentTime + t, b = c.createBuffer(1, Math.ceil(c.sampleRate * d), c.sampleRate), L = b.getChannelData(0); for (let i = 0; i < L.length; i++) L[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = .8; f.frequency.setValueAtTime(de, T); f.frequency.exponentialRampToValueAtTime(a, T + d); v.gain.setValueAtTime(.0001, T); v.gain.exponentialRampToValueAtTime(g, T + d * .15); v.gain.exponentialRampToValueAtTime(.0001, T + d); s.connect(f).connect(v).connect(bus); s.start(T);
}
// El golpe que acaba contigo
export const mazazo = () => { nota(120, 0, .9, { g: .4, tipo: 'sine', hasta: 28 }); nota(70, 0, .5, { g: .14, tipo: 'sawtooth', hasta: 30 }); aire(0, .35, .3, 2400, 200); };
// El cuerpo contra el suelo
export const desplome = () => { nota(95, 0, .3, { g: .34, tipo: 'sine', hasta: 34 }); aire(0, .22, .22, 700, 120); metal(620, .05, .06); metal(480, .19, .035); };
// Cada letra que se enciende, bajando
export const letra = i => { const f = 392 * 2 ** (-i / 9); nota(f, 0, .5, { g: .05, tipo: 'triangle' }); nota(f / 2, 0, .3, { g: .06, tipo: 'sine' }); };
// La llama se apaga
export const soplo = () => { aire(0, .9, .22, 1800, 180); nota(220, .1, 1.1, { g: .05, tipo: 'triangle', hasta: 55 }); };
// Golpecito seco. i: cuántos van; alegre: sube en vez de bajar
export const toc = (i, alegre) => { nota(alegre ? sube(523, i) : 180 - i * 14, 0, alegre ? .12 : .16, { g: alegre ? .06 : .16, tipo: alegre ? 'square' : 'sine', hasta: alegre ? undefined : 60 }); };
// Lo que queda de luz se va hacia arriba
export const alma = () => { for (let i = 0; i < 9; i++) nota(sube(392, i), i * .05, .35, { g: .035, tipo: 'sine' }); };

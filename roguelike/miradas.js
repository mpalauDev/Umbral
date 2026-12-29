// Lo que ve un entrenador: una franja recta delante de él, de una loseta de ancho. Quien la pisa, combate. Sin gráficos ni DOM.
// Una mirada se escribe con letras: hacia dónde mira, por turnos (N al fondo a la derecha de la pantalla, S hacia abajo a la izquierda, E abajo a la derecha, O arriba a la izquierda).
// 'S' no se gira nunca; 'EN' alterna dos lados; 'NESO' da la vuelta entera; repetir una letra la hace durar más. ':3' al final acorta la vista a tres losetas.
import { MACIZO } from './terreno.js';
export const RUMBOS = { N: [0, -1], S: [0, 1], E: [1, 0], O: [-1, 0] };
const AL_TRASPONER = { N: 'O', O: 'N', S: 'E', E: 'S' };
export const leeMirada = texto => { const [giros, n] = texto.split(':'); return { giros: [...giros], casillas: +n || 0 }; };
// La misma mirada cuando el mapa cambia filas por columnas
export const traspuesta = texto => texto.replace(/[NSEO]/g, c => AL_TRASPONER[c]);
// ¿Corta la vista esta loseta? tapa: lo que se puede mover o romper (bloques, rocas y zarzas) y sigue ahí. Un foso o el agua dejan ver
export const corta = (T, i, j, n, tapa) => { const t = T.t(i, j); return t === '.' || T.n(i, j) > n || tapa(i, j) || MACIZO.includes(t) && !'QRB'.includes(t); };
export const tapaDe = T => (i, j) => 'QRB'.includes(T.t(i, j));
// Losetas que se ven desde [i, j] hacia un lado, en orden, sin contar la suya
export function franja(T, i, j, rumbo, casillas, tapa = tapaDe(T)) {
  const [a, b] = RUMBOS[rumbo], n = T.n(i, j), L = []; for (let k = 1; k <= casillas && !corta(T, i + a * k, j + b * k, n, tapa); k++) L.push([i + a * k, j + b * k]); return L;
}

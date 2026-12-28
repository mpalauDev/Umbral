// Nombres que pone quien juega: el de su personaje (run.nombres, uno por jugador) y el de cada criatura que captura (c.mote). Sin DOM ni gráficos
export const LARGO = 12;
// Deja letras, cifras, espacios y pocos signos: el resultado se puede poner en HTML tal cual. Si no queda ninguna letra ni cifra, no vale y devuelve ''
export function limpia(t) {
  const s = [...String(t ?? '').normalize('NFC').replace(/['‘`´]/g, '’').replace(/[^\p{L}\p{M}\p{N} .,!?¡¿’_-]/gu, '').replace(/ +/g, ' ').trim()].slice(0, LARGO).join('').trim(); return /[\p{L}\p{N}]/u.test(s) ? s : '';
}
// c.nombre es lo que se enseña en todas partes: el nombre puesto o, si no tiene, el de su especie. Se llama cada vez que cambia de forma
export const nombra = (D, c) => { c.nombre = c.mote || D.criaturas[c.id].nombre; return c; };

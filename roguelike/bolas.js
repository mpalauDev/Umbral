// Reglas de las bolas de captura. Sin gráficos ni DOM. Cada bola es una fila de items.json con "capture_power"; aquí llegan ya leídas, de peor a mejor:
// { id, nombre, texto, precio, dibujo, potencia, segura, desde, colores, pesos: { hallazgo, tienda } }. llevo: { id: cuántas }
export const cuantas = llevo => Object.values(llevo).reduce((a, n) => a + n, 0);
// Las que quedan por gastar, de peor a mejor
export const quedan = (bolas, llevo) => bolas.filter(b => llevo[b.id] > 0);
// Sortea una por peso entre las que ya salen en esa planta (0 es la primera). sitio: 'hallazgo' o 'tienda'
export function sorteaBola(bolas, sitio, planta, rnd, fuera = []) {
  const L = bolas.filter(b => b.pesos[sitio] > 0 && b.desde <= planta + 1 && !fuera.includes(b.id)); let r = rnd() * L.reduce((s, b) => s + b.pesos[sitio], 0);
  for (const b of L) if ((r -= b.pesos[sitio]) < 0) return b.id; return L[0]?.id ?? null;
}
// Con cuáles se empieza. K: "captura" de combate/ajustes.json. Lo que nombre una bola que el catálogo no tiene, y las de más, van a la primera
export function deSalida(bolas, K, mas = 0) {
  const T = {}; if (!bolas.length) return T; const pon = (id, n) => { const k = bolas.some(b => b.id === id) ? id : bolas[0].id; if (n > 0) T[k] = (T[k] || 0) + n; };
  for (const [id, n] of Object.entries(K.bolasIniciales)) pon(id, n); pon(bolas[0].id, mas); return T;
}
// Una partida guardada antes de las bolas llevaba faroles, y una bola pudo venir de un mod que ya no está: pasan a la primera
export function alDia(bolas, run) {
  const T = {}; if (bolas.length) for (const [id, n] of [...Object.entries(run.bolas ?? {}), ['', run.faroles || 0]]) { const k = bolas.some(b => b.id === id) ? id : bolas[0].id; if (n > 0) T[k] = (T[k] || 0) + n; }
  const { faroles, ...r } = run; return { ...r, bolas: T };
}
// Se captura a un solo salvaje por combate: al último que quede en pie. Devuelve '' si se puede, o por qué no
export const noSePuede = ({ enPie, reserva, capturados }) => capturados ? 'Solo uno por combate' : enPie + reserva > 1 ? 'Deja solo uno' : '';

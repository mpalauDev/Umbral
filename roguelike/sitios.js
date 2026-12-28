// Los sitios de una sala de captura donde probar suerte: hierbas, agua y pesca. Cuáles tocan, dónde caben y quién sale en cada uno. Sin gráficos ni nombres propios.
// Los datos, en piso.captura.sitios de partida.json.
import { aTono, pesoComun } from './zonas.js';

// Qué clases salen en una sala: { hierbas: [mín, máx], clases: [{ id, forma, prob }] }. Las hierbas no se repiten mientras queden; las demás van por su probabilidad
export function sortearSitios(K, rnd) {
  const baraja = L => { L = [...L]; for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; };
  const H = baraja(K.clases.filter(c => c.forma === 'hierba')), n = K.hierbas[0] + Math.floor(rnd() * (K.hierbas[1] - K.hierbas[0] + 1)), agua = K.clases.filter(c => c.forma !== 'hierba').filter(c => rnd() < c.prob);
  const [a, ...b] = Array.from({ length: n }, (_, i) => H[i % H.length]); return [a, ...agua, ...b]; // por orden de sitio: si la sala se queda pequeña, se caen las últimas hierbas
}

// Dónde va cada uno. L: clases con su radio. sala: { lim, free(x, z, margen), entradas: [{ x, z }] }. Ninguno pisa la llegada desde una puerta ni corta el paso entre puertas, y a todos se llega sin pisar otro.
// Devuelve [{ clase, x, z }], con los que quepan
export function colocarSitios(L, sala, rnd, intentos = 60) {
  const { lim, free, entradas } = sala, puestos = [], S = .5, nx = Math.ceil((lim.x1 - lim.x0) / S), nz = Math.ceil((lim.z1 - lim.z0) / S), suelo = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) suelo.push(free(lim.x0 + i * S, lim.z0 + j * S, .33));
  const cel = p => Math.round((p.x - lim.x0) / S) + Math.round((p.z - lim.z0) / S) * (nx + 1);
  const vale = T => {
    const ok = k => suelo[k] && !T.some(q => Math.hypot(lim.x0 + k % (nx + 1) * S - q.x, lim.z0 + Math.floor(k / (nx + 1)) * S - q.z) < q.clase.radio + .35), E = entradas.map(cel); if (!E.length) return true; if (!E.every(ok)) return false;
    const vistos = new Set([E[0]]), cola = [E[0]]; for (const k of cola) { const i = k % (nx + 1); for (const n of [i ? k - 1 : -1, i < nx ? k + 1 : -1, k - nx - 1, k + nx + 1]) if (n >= 0 && n < suelo.length && !vistos.has(n) && ok(n)) { vistos.add(n); cola.push(n); } }
    return E.every(k => vistos.has(k)) && T.every(q => cola.some(k => Math.hypot(lim.x0 + k % (nx + 1) * S - q.x, lim.z0 + Math.floor(k / (nx + 1)) * S - q.z) < q.clase.radio + 1));
  };
  for (const clase of L) {
    const C = []; for (let k = 0; k < intentos; k++) {
      const x = lim.x0 + rnd() * (lim.x1 - lim.x0), z = lim.z0 + rnd() * (lim.z1 - lim.z0); if (!free(x, z, clase.radio * .9) || entradas.some(e => Math.hypot(e.x - x, e.z - z) < clase.radio + 1.1)) continue;
      const lejos = Math.min(6, ...puestos.map(q => Math.hypot(q.x - x, q.z - z) - q.clase.radio - clase.radio)); if (puestos.length && lejos < .9) continue; C.push({ clase, x, z, lejos: lejos + rnd() });
    }
    const q = C.sort((a, b) => b.lejos - a.lejos).slice(0, 12).find(c => vale([...puestos, c])); if (q) puestos.push({ clase, x: q.x, z: q.z });
  }
  return puestos;
}

// Quién puede salir en un sitio: { id: peso }. P: los pesos de la planta. Q: el censo de zonas.js. clase.tipos: solo de esos tipos; clase.sin: de esos no; clase.raras: por cuánto se multiplica el peso de las raras.
// Si en la planta hay menos de MINIMO del tipo, se traen las más cercanas en fuerza que quepan en ella
const MINIMO = 6;
export function pesosSitio(P, Q, clase, { planta, K, tramo }) {
  const es = (id, T) => Q[id].tipos.some(t => T.includes(t)), raras = O => Object.fromEntries(Object.entries(O).map(([id, p]) => [id, p * (Q[id].rareza === 'rara' ? clase.raras ?? 1 : 1)]));
  let ids = Object.keys(P); if (clase.sin) { const L = ids.filter(id => !es(id, clase.sin)); if (L.length >= MINIMO) ids = L; }
  if (!clase.tipos) return raras(Object.fromEntries(ids.map(id => [id, P[id]])));
  const L = ids.filter(id => es(id, clase.tipos)), O = Object.fromEntries(L.map(id => [id, P[id]]));
  if (L.length < MINIMO) for (const id of aTono(Object.keys(Q).filter(id => !P[id] && es(id, clase.tipos) && pesoComun(Q[id], planta, K) > 0), Q, tramo, MINIMO - L.length)) O[id] = pesoComun(Q[id], planta, K);
  return Object.keys(O).length ? raras(O) : P;
}

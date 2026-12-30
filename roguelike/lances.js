// Reglas de marcas, lazos, riesgos y encuentros. Sin gráficos ni DOM. Los datos: marcas.json, lazos.json, riesgos.json y encuentros.json.

// ---------- marcas
export const marcaDe = (K, id) => id ? K.lista.find(m => m.id === id) ?? null : null;
// Aplica a una criatura recién creada lo que da su marca
export function ponMarca(K, c, id) {
  const m = marcaDe(K, id); if (!m) return c; c.marca = m.id;
  for (const [k, v] of Object.entries(m.mult)) { if (k === 'vidaMax') { c.vidaMax = Math.round(c.vidaMax * v); c.vida = c.vidaMax; continue; } c[k] *= v; if (c.base && k in c.base) c.base[k] *= v; if (k === 'def') c.defBase *= v; } return c;
}
// Una marca al azar, distinta de la que ya tenga
export const sorteaMarca = (K, rnd, menos) => { const L = K.lista.filter(m => m.id !== menos); return L[Math.floor(rnd() * L.length)].id; };

// ---------- lazos
// Lo que gana el equipo por los tipos que junta: [{ tipo, n, valor }], y { variado, valor } si no repite ninguno. equipo: [{ tipos }]
export function lazosDe(K, equipo) {
  const n = {}; for (const c of equipo) for (const t of new Set(c.tipos)) n[t] = (n[t] || 0) + 1; const T = Object.keys(n);
  if (equipo.length >= K.variado.desde && T.every(t => n[t] === 1)) return [{ variado: true, n: equipo.length, valor: K.variado.valor }];
  return T.map(t => ({ tipo: t, n: n[t], valor: K.porTipo[Math.min(n[t], K.porTipo.length - 1)] })).filter(q => q.valor).sort((a, b) => b.valor - a.valor);
}
// Los mismos lazos como los lee el motor (criatura.mods): lazo.<tipo> o lazo.*, en tanto por uno
export const modsDe = L => Object.fromEntries(L.map(q => ['lazo.' + (q.variado ? '*' : q.tipo), q.valor / 100]));

// ---------- riesgos: el augurio de la planta y las sombras de la partida
export const augurioDe = (K, id) => id ? K.augurios.lista.find(a => a.id === id) ?? null : null;
export const riesgoDe = (K, { augurio, sombra = 0 } = {}, clave) => (augurioDe(K, augurio)?.efectos[clave] || 0) + K.sombras.lista.slice(0, sombra).reduce((s, q) => s + (q.efectos[clave] || 0), 0);
export const augura = (K, rnd, fuera = []) => { const L = K.augurios.lista.filter(a => !fuera.includes(a.id)); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L.slice(0, K.augurios.cuantos); };

// ---------- encuentros
// ¿Se puede pagar? Devuelve '' si sí, o lo que falta. t: { ceniza, llaves, bolas, mechas, equipo }
export function falta(pide, t) {
  if (!pide) return ''; if (pide.ceniza > t.ceniza) return `Te faltan ${pide.ceniza - t.ceniza} de ceniza`; if (pide.llaves > t.llaves) return pide.llaves > 1 ? `Necesitas ${pide.llaves} llaves` : 'Necesitas una llave';
  if (pide.bolas > t.bolas) return 'Te faltan bolas'; if (pide.mecha > t.mechas) return 'No llevas ninguna mecha'; if (pide.equipo > t.equipo) return `Necesitas ${pide.equipo} criaturas`; return '';
}
// Una salida de una opción con azar, según su peso
export function sale(azar, rnd) { let r = rnd() * azar.reduce((s, a) => s + a.peso, 0); for (const a of azar) if ((r -= a.peso) < 0) return a; return azar[azar.length - 1]; }
// Uno que no haya salido aún en la partida; si ya han salido todos, cualquiera. Los que llevan «region» o «fase» solo salen allí y a esa hora, y en su región salen la mitad de las veces
export const eligeLance = (K, rnd, vistos = [], { region, fase } = {}) => { const V = K.lista.filter(e => (!e.region || e.region === region) && (!e.fase || [].concat(e.fase).includes(fase))), L = V.filter(e => !vistos.includes(e.id)), suyos = L.filter(e => e.region), Q = suyos.length && suyos.length < L.length && rnd() < .5 ? suyos : L.length ? L : V; return Q[Math.floor(rnd() * Q.length)].id; };

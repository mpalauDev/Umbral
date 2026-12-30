// Ensaya un combate muchas veces antes de jugarlo, para saber cuánto aguantaría tu equipo de verdad: tipos, velocidad, estados y PP incluidos. Sin gráficos ni DOM. M es el motor; D, los datos.
// Lo usa el combate contra las aves (roguelike/santuarios.js).

// Lo que se puede elegir en la pantalla de combate: el movimiento básico solo sale cuando no queda otro
export const elegibles = (M, D, c) => { const L = M.legales(c), q = L.filter(a => a !== D.basico); return q.length ? q : L; };

// Un combate entero con copias: equipo contra una sola rival. Quien juega es como cualquiera: casi siempre elige el golpe que más quita, y 'azar' de las veces, uno cualquiera. Devuelve si gana
export function combate(M, D, equipo, rival, azar = 0, rnd = Math.random) {
  const copia = c => M.entrar(M.recarga({ ...c, pp: { ...c.pp } })), T = equipo.filter(c => c.vida > 0).map(copia), f = copia(rival), b = M.batalla([T[0] ?? null, T[1] ?? null], [f, null]), banca = T.slice(2); b.banca = () => false; for (const c of [T[0], T[1], f]) if (c) M.llegada(b, c);
  const vale = (h, a) => { const A = D.ataques[a]; return (M.prever(b, { lado: 0, hueco: h, ataque: a, objetivo: 0 })[0]?.dano ?? 0) * (A.precision ?? 100) * (A.retraso ? .5 : 1); };
  for (let ronda = 0; ronda < 60 && f.vida > 0 && b.lados[0].some(c => c?.vida > 0); ronda++) {
    const I = M.intenciones(b), Q = []; b.lados[0].forEach((c, h) => { if (!(c?.vida > 0)) return; const L = elegibles(M, D, c); if (!L.length) return; Q.push({ lado: 0, hueco: h, objetivo: 0, ataque: rnd() < azar ? L[Math.floor(rnd() * L.length)] : L.map(a => [a, vale(h, a)]).reduce((m, q) => q[1] > m[1] ? q : m)[0] }); }); if (I[0]) Q.push({ lado: 1, hueco: 0, ...I[0] });
    for (const q of M.orden(b, Q)) { if (!(b.lados[q.lado][q.hueco]?.vida > 0) || f.vida <= 0) continue; if (q.lado && !(b.lados[0][q.objetivo]?.vida > 0)) q.objetivo = b.lados[0].findIndex(c => c?.vida > 0); if (q.objetivo >= 0) M.actuar(b, q); }
    if (f.vida > 0) M.finRonda(b); for (const h of [0, 1]) if (b.lados[0][h]?.vida <= 0) { const c = b.lados[0][h] = banca.shift() ?? null; if (c) M.llegada(b, c); }
  }
  return f.vida <= 0;
}

// Busca cuánta fuerza tiene que tener la rival para que ganes 'meta' de las veces (0 a 1). rival(k): ella con fuerza k, donde 1 es la de partida. Es un generador: cada paso es un combate, para poder repartirlos; al acabar devuelve k
export function* ensaya(M, D, equipo, rival, { meta, veces, azar }, rnd = Math.random) {
  let x = 0, suma = 0, n = 0; for (let i = 0; i < veces; i++) { x += .7 / (1 + i / 12) * ((combate(M, D, equipo, rival(Math.exp(x)), azar, rnd) ? 1 : 0) - meta); x = Math.max(-3, Math.min(3, x)); if (i >= veces / 3) { suma += x; n++; } yield x; } return n ? Math.exp(suma / n) : 1;
}

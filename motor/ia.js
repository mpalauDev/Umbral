// IA rival. No conoce ningún movimiento: lee la preferencia de su ficha (campo "ai") y, si no la trae, la deduce de sus efectos.
//   "ai": { "order": 2, "rules": [{ "when": { "target.status": "quema" }, "p": 0.3 }, { "p": 0.85 }] }   se prueban por "order"; vale la primera regla que se cumple
//   "ai": false                                                                                          la IA nunca lo elige por su cuenta
import { cumple } from './condiciones.js';
import { EFECTOS } from './efectos.js';
export function crearIA(D, m, rnd) {
  const orden = new Map(Object.entries(D.ataques).filter(([, a]) => a.ia?.rules).sort((a, b) => (a[1].ia.order ?? 0) - (b[1].ia.order ?? 0)).map(([id], i) => [id, i]));
  // Ganas de usar un movimiento sin regla propia, de 0 a 1
  const deducida = (a, x) => {
    const c = x.self, r = x.target;
    if (a.categoria === 'estado') {
      // Manda lo más útil de lo que hace (curar antes que animar, y animar antes que cubrirse). Atraer golpes no decide por sí solo
      const peso = e => EFECTOS[e.effect].usa ? e.effect === 'apply_status' && D.estadosAlterados[e.status]?.redirects ? -1 : EFECTOS[e.effect].ia : -2, mejor = a.efectos.reduce((q, e) => !q || peso(e) > peso(q) ? e : q, null);
      return mejor && peso(mejor) >= 0 ? EFECTOS[mejor.effect].usa({ m, atq: c, campo: x.campo }, mejor, mejor.target === 'target' ? r : c) : .3;
    }
    if (a.retraso) return c.espera ? 0 : .6;
    if (a.efectos.some(e => e.effect === 'apply_status' && e.target === 'target' && D.estadosAlterados[e.status]?.tick && m.estados.tiene(r, e.status))) return .35;
    if (a.dano?.multipliers?.some(q => q.when?.field && cumple(q.when, x))) return .9;
    return a.contraataca ? .3 : .65;
  };
  // Movimiento contra un rival concreto. Se elige antes de la ronda y se enseña al jugador como intención
  function intencion(c, rival, campo) {
    // Tiene en cuenta los tipos: nunca usa un ataque al que el rival es inmune y evita los poco eficaces.
    const x = { self: c, target: rival, campo }, L = m.legales(c).filter(a => !D.ataques[a].dano?.needs || cumple(D.ataques[a].dano.needs, x)), ef = a => D.ataques[a].categoria === 'estado' || D.ataques[a].contraataca ? 1 : m.mult(m.tipoDe(c, D.ataques[a]), rival.tipos);
    const si = (a, p) => rnd() < p * (ef(a) >= 1 ? 1 : ef(a));
    for (const a of [...new Set(L)].filter(a => orden.has(a)).sort((p, q) => orden.get(p) - orden.get(q))) if (si(a, D.ataques[a].ia.rules.find(r => cumple(r.when, x))?.p ?? 0)) return a;
    for (const a of L.filter(q => D.ataques[q].ia !== false && !D.ataques[q].ia?.rules && q !== m.basico).sort(() => rnd() - .5)) if (si(a, deducida(D.ataques[a], x))) return a;
    // El básico solo sale cuando no queda ningún otro: si no, el que más daño haga
    if (m.PP) { const q = L.filter(a => a !== m.basico && ef(a) > 0 && D.ataques[a].ia !== false), g = q.filter(a => D.ataques[a].danos.length && D.ataques[a].categoria !== 'estado'); if (g.length) return g.map(a => [a, m.dano(c, rival, a, campo, { azar: false })]).sort((p, r) => r[1] - p[1])[0][0]; if (q.length) return q[Math.floor(rnd() * q.length)]; }
    return m.basico;
  }
  // En 2 contra 2: elige ataque y hueco objetivo. Prefiere rematar y donde más daño hace, pero no siempre.
  function decidir(c, rivales, campo) {
    // Una criatura estratega (los entrenadores en Hardcore) remata siempre que puede y no se despista
    const remata = r => m.legales(c).filter(a => D.ataques[a].danos.length && D.ataques[a].categoria !== 'estado' && !D.ataques[a].retraso && !D.ataques[a].contraataca && D.ataques[a].ia !== false && (!D.ataques[a].dano?.needs || cumple(D.ataques[a].dano.needs, { self: c, target: r, campo }))).map(a => [a, m.dano(c, r, a, campo, { azar: false })]).filter(q => q[1] >= r.vida).sort((p, q) => (D.ataques[q[0]].precision ?? 101) - (D.ataques[p[0]].precision ?? 101) || q[1] - p[1])[0]?.[0];
    const op = rivales.map((r, i) => ({ r, i })).filter(o => o.r && o.r.vida > 0).map(({ r, i }) => {
      const ataque = c.estratega && remata(r) || intencion(c, r, campo), d = m.dano(c, r, ataque, campo, { azar: false });
      return { ataque, objetivo: i, valor: d >= r.vida ? 2 : d / r.vida };
    }).sort((x, y) => y.valor - x.valor);
    if (!op.length) return null;
    const { ataque, objetivo } = op[op.length > 1 && !c.estratega && rnd() < D.combate.iaDespiste ? 1 : 0];
    return { c, ataque, objetivo };
  }
  return { intencion, decidir };
}

// Desafíos de linaje durante la partida: qué ha hecho cada criatura tuya en los combates, y los dones que se ganan con ello.
// Son métodos de Game (se añaden a su prototipo en game.js). Los datos están en criaturas/linaje.json; las reglas, en criaturas/progreso.js.
import { snd } from '../audio/audio.js';

// Lo que suma un movimiento ya resuelto, antes de retirar a las caídas. x: quien actúa ({ l, c }); golpes: [{ c, dano, critico, eficaz }], c es quien lo recibe.
// tocadas: las tuyas que han recibido daño en este combate. Devuelve { remates, eficaces, criticos } si quien actúa es tuya
export function cuentaGolpes(x, golpes, tocadas) {
  if (x.l) { for (const g of golpes) if (g.dano > 0 && !g.rival) tocadas.add(g.c); return null; }
  const L = golpes.filter(g => g.rival && g.dano > 0); return { remates: new Set(L.filter(g => g.c.vida <= 0).map(g => g.c)).size, eficaces: L.filter(g => g.eficaz).length, criticos: L.filter(g => g.critico).length };
}
// Barras para el final de la partida: desafíos que han avanzado en ella, los conseguidos al final. hecho: { raiz: { cuenta: cuánto ha sumado } }
export function deLinaje(prog, hecho, tope = 4) {
  const L = Object.entries(hecho || {}).filter(([id]) => prog.D.criaturas[id]).flatMap(([id, H]) => prog.desafios(id).filter(d => H[d.que] > 0).map(d => { const de = Math.max(0, d.van - H[d.que]); return de >= d.n ? null : { icono: d.icono, nombre: `${prog.ficha(id).nombre}: ${d.nombre}`, dice: d.dice, de, a: d.van, max: d.n, hecha: d.hecho }; }).filter(Boolean));
  return L.sort((p, q) => q.hecha - p.hecha || q.a / q.max - p.a / p.max).slice(0, tope).reverse();
}

export const Linaje = {
  // Suma n a una cuenta de la familia de c. run.linaje guarda lo de esta partida y run.logros, lo conseguido sin anunciar
  cuentaLinaje(c, que, n = 1) {
    if (!n || !this.run || !this.D.linaje || this.prog.ficha(this.prog.base(c.id)).rareza === 'jefe') return; const R = this.run, b = this.prog.base(c.id), { suma, nuevos } = this.prog.avanza(b, que, n);
    if (suma) { const H = (R.linaje ||= {})[b] ||= {}; H[que] = (H[que] || 0) + suma; } for (const d of nuevos) { (R.logros ||= []).push([b, d.id]); if (d.caramelos) for (const L of [R.esp, R.car]) L[b] = (L[b] || 0) + d.caramelos; }
  },
  golpeLinaje(b, x, ev) {
    const G = (ev.golpes || []).map(g => ({ ...g, u: b.L[g.lado]?.[g.hueco] })).filter(g => g.u), tipo = ev.ataque ? b.type(x, ev.ataque) : null;
    const n = cuentaGolpes(x, G.map(g => ({ c: g.u.c, rival: !!g.u.l, dano: g.dano, critico: g.critico, eficaz: !!tipo && this.M.mult(tipo, g.u.c.tipos) > 1.05 })), b.tocadas ||= new Set()); if (n) for (const k in n) this.cuentaLinaje(x.c, k, n[k]);
  },
  // Al ganar un combate. mando: era un líder o un jefe
  combateLinaje(b, r, mando) { for (const c of r.jugaron) { if (r.why !== 'win' || !this.team.includes(c)) continue; this.cuentaLinaje(c, 'combates'); if (!b.tocadas?.has(c)) this.cuentaLinaje(c, 'intactas'); if (mando) this.cuentaLinaje(c, 'lideres'); } },
  // Los dones que lleva puestos su familia pasan a la criatura
  ponDones(c) { const d = this.prog.dones(c.id); if (d) c.linaje = d; else delete c.linaje; },
  // Anuncia los desafíos recién cumplidos. El don vale desde ya si tenía hueco
  async avisaLinaje() {
    const L = this.run?.logros; if (!L?.length) return; this.run.logros = []; this.save();
    for (const [b, id] of L) {
      const d = this.prog.desafios(b).find(q => q.id === id), i = this.team.findIndex(c => this.prog.base(c.id) === b), c = this.team[i], a = this.allies[i]; if (!d) continue;
      if (c && d.puesto) { this.ponDones(c); this.setLevel(c, c.nivel); } snd('mejora'); this.ui.banner(d.nombre, `${c?.nombre ?? this.prog.ficha(b).nombre} supera un desafío y gana «${d.don.nombre}»`, 'luz', true);
      if (a && !a.off) { a.flash = 1; this.fx.pillar(a.pos, .5, 'luz', 50); this.fx.ring(a.pos, 2.4, 'luz', .5); } this.ui.hud(); await this.wait(1.7);
    }
  }
};

// Elegir la criatura inicial, ya abajo: el profesor saca las cápsulas en su laboratorio y cada jugador se lleva una, con una naturaleza al azar que queda desbloqueada.
// Son métodos de Game (se añaden a su prototipo en game.js). Cuáles hay y cuáles están abiertas, en iniciales.js; lo que dice el profesor, en "guia" de mundos.json.
import { SHINY, traje, vestida } from '../criaturas/trajes.js';
import { RIGHT } from '../render/gfx.js';
import { necesita } from '../criaturas/actor.js';
import { TC } from '../interfaz/icons.js';
import { snd } from '../audio/audio.js';
import { todas, abierta, mundoDe } from './iniciales.js';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

export const Eleccion = {
  // Al empezar cada partida (run.elige). No se guarda hasta que acaba la salida (eligeSalida): quien salga a medias vuelve a elegir
  async eligeInicial() {
    const R = this.run, m = this.meta; if (!R.elige) return; this.mode = 'choice';
    await necesita(todas(this.D).filter(id => this.prog.shiny(id)).map(id => vestida(id, SHINY))); await this.recibeGuia(); if (this.run !== R) return;
    const suyas = this.region.iniciales, L = suyas ? Object.keys(this.D.criaturas).filter(id => suyas.includes(this.D.criaturas[id].num) && !this.D.criaturas[id].formaDe && !this.D.criaturas[id].varianteDe).map(id => ({ id, abierta: true, donde: '' })) : todas(this.D).filter(id => this.D.criaturas[id]).map(id => { const w = mundoDe(this.D, id); return { id, abierta: abierta(this.D, m, id), donde: this.D.mundos?.find(q => q.id === w)?.nombre ?? 'otro mundo' }; }), antes = m.starters || [], T = [];
    for (let j = 0; j < (R.dos ? 2 : 1); j++) { const id = await this.ui.inicial(L, { j: R.dos ? j : undefined, tomadas: T, antes: antes[j], nivel: 1 + R.ventaja + this.talento('nivel_salida') }); T.push(id); await this.sacaInicial(id, j); }
    R.sts = T; if (!suyas) m.starters = T.slice(); /* las de otra región no cambian con cuáles se sale en la primera */ delete R.elige; this.save(); this.luzFarol(); this.ui.hud();
    necesita(T.flatMap(id => this.D.partidaDemo.starters[id]?.primera ?? [])); await this.despideGuia();
  },
  // Entra en el equipo y salta de su cápsula al suelo, a tu lado. Quien empieza más abajo la recibe ya crecida
  async sacaInicial(id, j) {
    const R = this.run, v = R.ventaja, nv = 1 + v, c = this.mio(v ? this.cabe(id) ? this.formaAqui(id, nv) : this.prog.forma(id, nv) : id, nv + this.talento('nivel_salida'), this.prog.naturalezaInicial(id)), nueva = this.prog.consigue(id, c.naturaleza); if (R.dos) c.j = j; await necesita([traje(c)]);
    const h = this.hero.position, de = (this.mesaGuia ?? h).clone(), a = this.spawnAlly(traje(c), j), y = this.mesaGuia ? 1.1 : 2.2, a0 = h.clone().addScaledVector(RIGHT, j ? 1.2 : -1.2); this.team.push(c); this.room.move(a0, .4);
    a.pos.copy(de); a.y = y; a.flash = 1; a.face(a0.clone().sub(de).dot(RIGHT)); snd('invocar', { gain: .7 }); this.fx.burst(de.clone().setY(y + .2), 30, 'luz', 3, { up: 1.5 });
    await this.tween(.5, t => { a.pos.lerpVectors(de, a0, t); a.y = y * (1 - t) + Math.sin(t * Math.PI) * 1.1; }); a.y = 0; a.squash(1.25, .75); this.fx.dust(a0, 8); this.fx.ring(a0, 1.5, 'luz'); snd('paso'); this.ui.float(a.top, `¡${c.nombre}!`, TC[c.tipos[0]]); await this.wait(.45);
    if (nueva) { this.ui.banner(esc(this.D.naturalezas[c.naturaleza].nombre), `Naturaleza nueva para ${esc(c.nombre)}`, c.tipos[0], true); await this.wait(1.4); } // ya es suya para siempre
  }
};

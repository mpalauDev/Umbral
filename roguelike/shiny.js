// Lo que pasa en la partida con las criaturas shiny: el sorteo, la escena de encontrarse una y elegir con qué color va la tuya.
// Son métodos de Game (se añaden a su prototipo en game.js). Las reglas, en criaturas/trajes.js y progreso.js; la suerte, en piso.shiny de partida.json; los botones de elegir, trajes() en interfaz/ui.js.
import { SHINY, sorteaShiny, traje, tieneShiny } from '../criaturas/trajes.js';
import { snd } from '../audio/audio.js';

export const Shiny = {
  // El azar va aparte del de la partida: que haya dibujos shiny o no, no cambia lo demás que sale
  sorteaShiny(L) { return sorteaShiny(L, this.truco('shiny') ? 1 : this.D.piso.shiny?.suerte); },
  // Empieza un combate con salvajes: si alguna es shiny, destella y su familia queda desbloqueada, se capture o no
  async asomaShiny(T) {
    for (const [i, c] of T.slice(0, 2).entries()) {
      if (traje(c) === c.id) continue; const a = this.foes[i], nueva = this.prog.abreShiny(c.id); if (nueva) this.save();
      snd('reliquia'); if (a && !a.off) { a.flash = 1; this.fx.star(a.mid, 2.6, 'luz', .5); this.fx.burst(a.mid, 60, 'luz', 4.5, { up: 2, l: 1 }); this.fx.ring(a.pos, 2.6, 'luz', .6); }
      this.ui.banner(this.D.criaturas[c.id].nombre, '¡Es shiny!', c.tipos[0], true, nueva ? 'Desbloqueado: desde ahora eliges si la tuya va normal o shiny' : ''); await this.wait(nueva ? 2.4 : 1.5);
    }
  },
  // ¿Se puede elegir color para esta criatura? Hace falta tenerlo desbloqueado y que su forma tenga dibujo shiny
  eligeTraje(c) { return tieneShiny(c.id) && this.prog.shiny(c.id); },
  // Viste a una de las tuyas. La elección queda para las próximas de su familia
  viste(c, variante) { if (!this.eligeTraje(c)) return false; const v = variante === SHINY ? SHINY : null; if (v) c.variante = v; else delete c.variante; this.prog.ponTraje(c.id, v); this.save(); return true; }
};

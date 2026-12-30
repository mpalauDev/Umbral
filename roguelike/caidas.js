// Qué pasa con una criatura debilitada. Se queda así hasta que la levante un objeto de revivir (los que llevan "revive" en items.json): se compra en la tienda, sale en cofres o la da alguien.
// En Hardcore no la levanta nada: se pierde para el resto de la partida (viaje.js).
// Ninguna cura la levanta: ni la de después de un combate, ni la hoguera, ni el caldo, ni subir de nivel o de planta.
// Son métodos de Game (se añaden a su prototipo en game.js).
export const enPie = c => !(c.vida <= 0);
// Las que siguen en pie, delante; el resto conserva su orden
export const delante = L => [...L.filter(enPie), ...L.filter(c => !enPie(c))];
// El objeto más sencillo que levanta a una sola criatura, o null si el catálogo no tiene ninguno
export const paraLevantar = objetos => objetos.filter(o => o.revive && !o.todos && !o.equipa).sort((a, b) => a.precio - b.precio)[0] ?? null;

export const Caidas = {
  get caidas() { return this.team.filter(c => !enPie(c)); },
  get objetoRevivir() { return this.enHardcore ? null : paraLevantar(this.D.objetos); },
  // Con qué parte de la vida vuelve una criatura que se levanta con k: la reliquia de la campana la deja entera y un talento le suma algo
  alLevantar(k) { return this.has('campana_de_rescate') ? 1 : Math.min(1, k * (1 + this.entrena('revive') / 100)); },
  // Levanta a c. Devuelve la vida que recupera, 0 si no estaba caída
  levanta(c, k) { if (enPie(c) || this.enHardcore) return 0; c.vida = Math.max(1, Math.round(c.vidaMax * this.alLevantar(k))); this.ordena(); return c.vida; },
  // Quién empieza un combate en pie. Si el equipo entero cae y tiene otra oportunidad, solo vuelven esas: las que ya estaban debilitadas siguen igual
  apuntaVivas() { this.empezaron = new Set(this.team.filter(enPie)); },
  // Todo el equipo ha caído, pero la partida sigue: las que empezaron el combate vuelven con la parte k de su vida
  reponVivas(k) { const S = this.empezaron; for (const c of this.team) { this.M.entrar(c); c.vida = !S || S.has(c) ? Math.max(1, Math.round(c.vidaMax * k)) : 0; } this.ordena(); },
  // ¿Ha caído alguna en este combate? Las que ya venían debilitadas no cuentan
  get huboCaidas() { return this.team.some(c => !enPie(c) && (!this.empezaron || this.empezaron.has(c))); },
  avisaCaidas() { const o = this.objetoRevivir; if (o && this.caidas.length) this.ensenaAviso('caidas', `Una criatura debilitada ya no se levanta sola: hace falta un objeto como «${o.nombre}». Lo venden en la tienda de cada planta y sale en los cofres.`); }
};

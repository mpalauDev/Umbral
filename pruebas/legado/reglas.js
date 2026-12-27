// Motor de referencia del combate. Sin DOM: la demo puede importarlo o copiar sus reglas.
export function crearMotor(D, rnd = Math.random) {
  const C = D.combate;
  // Reliquias: c.mods = {'combate.quemaduraTurnos': 4, cometa_conserva_1: true}. Solo afectan a quien las lleva.
  const val = (c, ruta) => c.mods?.[ruta] ?? ruta.split('.').reduce((o, k) => o?.[k], D);
  // Tabla de 18 tipos: x2, x0.5, x0; con dos tipos se multiplican (de x0 a x4).
  const mult = (tipo, tipos) => tipo ? tipos.reduce((m, t) => m * (D.tipos[tipo].contra[t] ?? 1), 1) : 1;
  // Habilidad pasiva (combate/habilidades.json): c.habilidad es su id y esto, su efecto.
  const NADA = {}, hab = c => D.habilidades?.[c.habilidad]?.efecto ?? NADA;
  const STATS = ['vida', 'ataque', 'defensa', 'ataqueEsp', 'defensaEsp', 'velocidad'];
  // Genes de los rivales. Los de tus criaturas salen de lo desbloqueado en su especie (criaturas/progreso.js).
  const tirarGenes = (perfectos = 0, resto = true) => { // resto = false: los que no son perfectos se quedan a 0
    const ivs = Object.fromEntries(STATS.map(s => [s, resto ? Math.floor(rnd() * (D.genes.ivMax + 1)) : 0]));
    const libres = [...STATS];
    for (let i = 0; i < perfectos; i++) ivs[libres.splice(Math.floor(rnd() * libres.length), 1)[0]] = D.genes.ivMax;
    const N = Object.keys(D.naturalezas);
    return { ivs, naturaleza: N[Math.floor(rnd() * N.length)] };
  };
  // IV de 0 a 31, cada estadística sale de (2 x base + IV), así que un IV suma IV / (2 x base).
  // genes.equivale pasa las estadísticas de aquí a la escala de base  (0 a 255). IV 0 no resta nada: es la especie tal cual.
  // La naturaleza sube un 10% una estadística y baja otra (nunca la vida).
  const factorGenes = (s, base, ivs, naturaleza) => {
    const n = D.naturalezas[naturaleza], p = D.genes.naturalezaPct;
    const iv = ivs ? 1 + ivs[s] / (2 * base * D.genes.equivale[s]) : 1;
    return iv * (n?.sube === s ? 1 + p : n?.baja === s ? 1 - p : 1);
  };
  // Sin extra.ivs ni extra.naturaleza, la criatura es neutra. Para una nueva: crear(id, nivel, {...extra, ...tirarGenes()}).
  const crear = (id, nivel = 1, extra = {}) => {
    const b = D.criaturas[id], k = 1 + C.nivelBonus * (nivel - 1), ma = extra.multAtaque ?? 1;
    const ivs = extra.ivs ?? null, naturaleza = extra.naturaleza ?? null, st = s => b[s] * factorGenes(s, b[s], ivs, naturaleza);
    const vidaMax = Math.round(st('vida') * k * (extra.multVida ?? 1));
    return { id, nivel, tipos: b.tipos, tipoGolpe: b.tipoGolpe, ivs, naturaleza, habilidad: extra.habilidad ?? null, aguantado: false, vidaMax, vida: vidaMax,
      atk: st('ataque') * k * ma, def: st('defensa'), defBase: st('defensa'), ate: st('ataqueEsp') * k * ma, dfe: st('defensaEsp'),
      vel: st('velocidad') * (hab({ habilidad: extra.habilidad }).multVelocidad ?? 1), ataques: extra.ataques ?? b.ataques, carga: extra.mods?.['combate.cargaInicial'] ?? C.cargaInicial, quema: 0, quemaDano: 0,
      mods: extra.mods ?? {}, veneno: 0, venenoPaso: 0, freno: 0, animo: 0, debil: 0, provoca: false, apoyos: 0, racha: 0, contra: false, tormenta: 0, ultimo: null, bloqueo: null, bloqueoRondas: 0,
      esquiva: false, muro: 0, muroRondas: 0, jefe: !!extra.jefe, entrenador: !!extra.entrenador, elite: !!extra.elite };
  };
  // Al empezar cada combate o entrar al campo: se limpian estados, se conserva la vida.
  const entrar = c => Object.assign(c, { carga: Math.min(C.cargaMax, val(c, 'combate.cargaInicial') + (hab(c).cargaExtra ?? 0)), aguantado: false, quema: 0, esquiva: false, muro: 0, muroRondas: 0, def: c.defBase, veneno: 0, venenoPaso: 0, freno: 0, animo: 0, debil: 0, provoca: false, apoyos: 0, racha: 0, contra: false, tormenta: 0, ultimo: null, bloqueo: null, bloqueoRondas: 0 });
  const coste = a => D.ataques[a].coste === 'todo' ? D.ataques[a].costeMin : D.ataques[a].coste;
  const puede = (c, a) => c.carga >= coste(a) && !(c.bloqueoRondas > 0 && c.bloqueo === a);
  const legales = c => c.ataques.filter(a => puede(c, a));
  const campo = () => ({ oscuras: 0 });

  function dano(atq, def, id, campo, { reflejo = false, carga = atq.carga, azar = true, pot = null, area = 1 } = {}) {
    const a = D.ataques[id];
    let p = pot ?? a.potencia ?? 0;
    if (a.potenciaPorDefensa) p = a.potenciaPorDefensa * atq.def;
    if (a.potenciaPorRepetir) p += a.potenciaPorRepetir * Math.min(atq.racha, a.repeticionesMax);
    if (a.multEstado && (def.quema > 0 || def.veneno > 0)) p *= a.multEstado;
    if (a.potenciaPorCarga) p = a.potenciaPorCarga * carga;
    if (a.potenciaVidaPerdida) p += val(atq, `ataques.${id}.potenciaVidaPerdida`) * (1 - atq.vida / atq.vidaMax);
    if (a.multOscuras && campo.oscuras > 0) p *= val(atq, `ataques.${id}.multOscuras`);
    if (!p) return 0;
    const v = azar ? 1 - C.varianza + 2 * C.varianza * rnd() : 1;
    const m = mult(a.tipo === 'propio' ? atq.tipoGolpe : a.tipo, def.tipos);
    if (!m) return 0; // inmune
    const h = hab(atq), propio = atq.tipos.includes(a.tipo === 'propio' ? atq.tipoGolpe : a.tipo);
    if (propio) p *= (h.multPropio ?? 1) * (h.multVidaBaja && atq.vida < atq.vidaMax * h.vidaBaja ? h.multVidaBaja : 1);
    if (h.multContraEstado && (def.quema > 0 || def.veneno > 0 || def.debil > 0 || def.freno > 0)) p *= h.multContraEstado;
    if (h.multOscuras && campo.oscuras > 0) p *= h.multOscuras;
    p *= hab(def).multRecibido ?? 1;
    const [A, B] = a.categoria === 'especial' ? [atq.ate, def.dfe] : [atq.atk, def.def];
    return Math.max(1, Math.round(p * A / B * m * (reflejo ? 1 + val(atq, 'combate.reflejoBonus') : 1) * (atq.animo > 0 ? C.multAnimo : 1) * (def.debil > 0 ? C.multDebilitado : 1) * area * v));
  }
  // Un impacto sobre def: esquiva, muro, vida y carga. Devuelve {dano, absorbido, fallo}.
  function impacto(atq, def, d, a, daCarga = true) {
    const out = { dano: 0, absorbido: 0, fallo: false };
    if (!d || def.vida <= 0) return out;
    if (def.esquiva) {
      def.esquiva = false;
      if (atq.jefe) d = Math.round(d * C.apagonContraJefe); else { out.fallo = true; return out; }
    }
    if (!a.atraviesaMuro) { out.absorbido = Math.min(def.muro, d); def.muro -= out.absorbido; d -= out.absorbido; }
    if (d >= def.vida && def.vida > 1 && !def.aguantado && hab(def).aguanta) { d = def.vida - 1; def.aguantado = out.aguanta = true; }
    out.dano = Math.min(def.vida, d); def.vida -= out.dano;
    if (daCarga) def.carga = Math.min(C.cargaMax, def.carga + C.cargaAlRecibirGolpe);
    return out;
  }
  // op.rivales y op.aliados: criaturas en el campo de cada bando (huecos vacíos = null). def es el objetivo elegido.
  // Devuelve {quien, c, ataque, copiado?, golpes: [{c, dano, absorbido, fallo, inmune?, bloquea?, contra?}]}.
  function actuar(atq, def, id, campo, op = {}) {
    if (atq.vida <= 0) return null;
    const vivas = L => (L ?? []).filter(c => c && c.vida > 0);
    const rivales = vivas(op.rivales ?? [def]), aliados = vivas(op.aliados ?? [atq]);
    if (!def || def.vida <= 0) def = rivales[0];
    // Provocar: los ataques a un solo objetivo van a quien provoca.
    const cebo = rivales.find(c => c.provoca);
    if (cebo) def = cebo;
    if (!puede(atq, id)) id = 'golpe';
    const pedido = id, carga = atq.carga;
    let a = D.ataques[id];
    if (!def && a.categoria !== 'estado') return null; // ya no queda a quién pegar: no gasta carga
    atq.carga -= a.coste === 'todo' ? carga : a.coste;
    if (a.coste === 'todo' && atq.mods?.cometa_conserva_1) atq.carga = 1;
    let potCarga = carga;
    if (a.copia) { // Pasar página: usa el último ataque del objetivo sin pagar su coste; una copia de Cometa vale 2 cargas
      const u = def?.ultimo;
      id = u && !D.ataques[u].copia ? u : 'golpe'; a = D.ataques[id]; potCarga = C.copiaCargas;
    }
    const ev = { quien: atq.id, c: atq, ataque: pedido, golpes: [], muro: !!a.muroPct, oscurece: !!a.oscurece, efectos: [] };
    if (id !== pedido) ev.copiado = id;
    atq.racha = a.potenciaPorRepetir && atq.ultimo === id ? atq.racha + 1 : 0;
    if (a.esquiva) atq.esquiva = true;
    if (a.oscurece) campo.oscuras = val(atq, 'combate.oscuridadRondas') + 1; // +1: la ronda actual no cuenta
    if (a.muroPct) for (const x of a.alcance === 'aliadas' ? aliados : [atq]) {
      x.muro = Math.round(val(atq, `ataques.${id}.muroPct`) * x.vidaMax * (aliados.length > 1 ? C.multArea : 1) / (x.jefe ? 2 : 1)); x.muroRondas = C.muroRondas;
    }
    const grupo = a.alcance === 'aliadas' ? aliados : [atq];
    // Curar cansa: cada uso de una misma criatura en el combate cura un 40% menos que el anterior.
    const fuerza = C.fatiga ** atq.apoyos;
    if (a.cura) atq.apoyos++;
    if (a.cura) for (const x of grupo) {
      const v = Math.min(x.vidaMax - x.vida, Math.round(a.cura * fuerza * x.vidaMax / (x.jefe ? 2 : 1)));
      x.vida += v; ev.efectos.push({ c: x, tipo: 'cura', valor: v });
    }
    if (a.anima) for (const x of grupo) { x.animo = C.animoRondas + 1; ev.efectos.push({ c: x, tipo: 'anima' }); }
    if (a.daCarga) for (const x of grupo) { x.carga = Math.min(C.cargaMax, x.carga + a.daCarga); ev.efectos.push({ c: x, tipo: 'carga', valor: a.daCarga }); }
    if (a.provoca) { atq.provoca = true; ev.efectos.push({ c: atq, tipo: 'provoca' }); }
    if (a.contraataca) atq.contra = id;
    if (a.retraso) { atq.retardado = id; atq.tormenta = a.retraso + 1; } // cae en finRonda; se pierde si quien la lanza cae o se retira
    if (!a.retraso && a.categoria !== 'estado' && !a.contraataca && def) {
      const blancos = a.alcance === 'area' ? rivales : [def];
      for (const x of blancos) ev.golpes.push(golpear(atq, x, id, campo, { ...op, carga: potCarga, area: blancos.length > 1 ? C.multArea : 1 }));
      const hecho = ev.golpes.reduce((q, g) => q + g.dano, 0);
      const caen = ev.golpes.filter(g => g.c.vida <= 0).length, gana = Math.min(C.cargaMax - atq.carga, caen * (hab(atq).cargaAlDerrotar ?? 0));
      if (gana > 0 && atq.vida > 0) { atq.carga += gana; ev.efectos.push({ c: atq, tipo: 'carga', valor: gana }); }
      if (a.drena && hecho && atq.vida > 0) { const v = Math.min(atq.vidaMax - atq.vida, Math.round(hecho * a.drena / (atq.jefe ? 2 : 1))); atq.vida += v; ev.efectos.push({ c: atq, tipo: 'cura', valor: v }); }
      if (a.retroceso && hecho && atq.vida > 1) { const v = Math.min(atq.vida - 1, Math.max(1, Math.round(hecho * a.retroceso))); atq.vida -= v; ev.efectos.push({ c: atq, tipo: 'retroceso', valor: v }); }
    }
    if (a.pierdeDefensa) atq.def = Math.max(atq.defBase * .5, atq.def - atq.defBase * a.pierdeDefensa);
    atq.ultimo = id;
    return ev;
  }
  function golpear(atq, def, id, campo, op) {
    const a = D.ataques[id], ev = { c: def, dano: 0, absorbido: 0, fallo: false };
    if (a.golpes) ev.toques = a.golpes;
    for (let i = 0; i < (a.golpes ?? 1); i++) {
      const r = impacto(atq, def, dano(atq, def, id, campo, op), a, i === 0);
      ev.dano += r.dano; ev.absorbido += r.absorbido; ev.fallo ||= r.fallo;
      if (r.aguanta) { ev.aguanta = true; break; }
    }
    // Un tipo inmune no recibe daño ni efectos.
    if (!mult(a.tipo === 'propio' ? atq.tipoGolpe : a.tipo, def.tipos)) ev.inmune = true;
    if (!(ev.dano + ev.absorbido > 0)) return ev;
    // El golpe que acierta deja su efecto aunque lo pare el muro. Quemadura y veneno no se acumulan: se renuevan.
    const parte = def.jefe ? 2 : 1;
    const inmune = hab(def).sinQuemaNiVeneno;
    if (a.quema && !inmune) { def.quema = val(atq, 'combate.quemaduraTurnos'); def.quemaDano = Math.max(1, Math.round(C.quemaduraPct * def.vidaMax / parte)); ev.quema = true; }
    if (a.envenena && !inmune && !def.veneno) { def.veneno = C.venenoPct.length; def.venenoPaso = 0; ev.envenena = true; }
    if (a.robaCarga && def.carga > 0) { def.carga--; atq.carga = Math.min(C.cargaMax, atq.carga + 1); }
    if (a.frena) { def.freno = C.frenoRondas + 1; ev.frena = true; }
    if (a.debilita) { def.debil = C.debilRondas + 1; ev.debilita = true; }
    if (a.bloquea) {
      const obj = def.eleccion && def.eleccion !== 'golpe' ? def.eleccion : def.ultimo;
      if (obj && obj !== 'golpe') { def.bloqueo = obj; def.bloqueoRondas = C.bloqueoRondas + 1; ev.bloquea = obj; }
    }
    if (def.contra && def.vida > 0 && atq.vida > 0) { // responde solo al primer golpe de la ronda
      const con = def.contra, c = D.ataques[con];
      def.contra = false;
      ev.contra = impacto(def, atq, dano(def, atq, con, campo, { pot: c.potenciaContra }), c).dano;
    }
    // Espinas: hace daño a quien le pega de cerca, pero no lo derrota
    if (hab(def).devuelve && a.categoria === 'fisico' && ev.dano > 0 && atq.vida > 1) { ev.espinas = Math.min(atq.vida - 1, Math.max(1, Math.round(hab(def).devuelve * atq.vidaMax / (atq.jefe ? 2 : 1)))); atq.vida -= ev.espinas; }
    return ev;
  }
  // Orden de la ronda. acciones: [{c, ataque}]. Prioridad: 2 defensas, 1 golpes rápidos, 0 resto; luego velocidad; empate al azar.
  // Cambios y farol van antes que todo esto.
  const ordenar = acciones => acciones.map(x => ({ x, p: +(D.ataques[x.ataque]?.prioridad ?? 0), v: x.c.vel * (x.c.freno > 0 ? C.multFreno : 1), e: rnd() }))
    .sort((m, n) => n.p - m.p || n.v - m.v || n.e - m.e).map(o => o.x);
  // Cierre de ronda. A y B: huecos de cada bando. Devuelve [{tipo: 'tormenta' | 'quema' | 'veneno' | 'regenera' | 'finMuro' | 'finOscuridad', c, dano?, golpes?}].
  function finRonda(A, B, campo) {
    const evs = [], vivas = L => L.filter(c => c && c.vida > 0);
    for (const [L, R] of [[A, B], [B, A]]) for (const c of vivas(L)) if (c.tormenta > 0 && --c.tormenta === 0) {
      const t = vivas(R);
      const id = c.retardado, blancos = D.ataques[id].alcance === 'area' ? t : [t.reduce((m, x) => x.vida < m.vida ? x : m, t[0])];
      if (t.length) evs.push({ tipo: 'tormenta', ataque: id, c, golpes: blancos.map(x => golpear(c, x, id, campo, { area: blancos.length > 1 ? C.multArea : 1 })) });
    }
    for (const c of vivas([...A, ...B])) {
      if (c.quema > 0) { c.vida = Math.max(0, c.vida - c.quemaDano); c.quema--; evs.push({ tipo: 'quema', c, dano: c.quemaDano }); }
      if (c.veneno > 0) {
        const d = Math.max(1, Math.round(C.venenoPct[c.venenoPaso++] * c.vidaMax / (c.jefe ? 2 : 1)));
        c.vida = Math.max(0, c.vida - d); c.veneno--; evs.push({ tipo: 'veneno', c, dano: d });
      }
      const cura = hab(c).curaRonda && c.vida > 0 ? Math.min(c.vidaMax - c.vida, Math.round(hab(c).curaRonda * c.vidaMax)) : 0;
      if (cura > 0) { c.vida += cura; evs.push({ tipo: 'regenera', c, dano: cura }); }
      c.contra = false; c.provoca = false;
      for (const k of ['freno', 'animo', 'debil']) if (c[k] > 0) c[k]--;
      if (c.bloqueoRondas > 0 && --c.bloqueoRondas === 0) c.bloqueo = null;
      if (c.muroRondas > 0 && --c.muroRondas === 0) { c.muro = 0; evs.push({ tipo: 'finMuro', c }); }
      c.carga = Math.min(C.cargaMax, c.carga + C.cargaPorRonda);
    }
    if (campo.oscuras > 0 && --campo.oscuras === 0) evs.push({ tipo: 'finOscuridad' });
    return evs;
  }
  // Ronda completa. A y B: [c | null, c | null]. acciones: [{c, ataque, objetivo: hueco rival 0 | 1}]; quien cambia o lanza el farol no lleva acción.
  function ronda(A, B, acciones, campo) {
    const evs = [];
    for (const c of [...A, ...B]) if (c) c.eleccion = null;
    for (const x of acciones) x.c.eleccion = x.ataque;
    for (const x of ordenar(acciones)) {
      const mio = A.includes(x.c) ? A : B.includes(x.c) ? B : null; // null: ya no está en el campo (capturada)
      if (!mio) continue;
      const otro = mio === A ? B : A;
      evs.push(actuar(x.c, otro[x.objetivo], x.ataque, campo, { rivales: otro, aliados: mio }));
    }
    return [...evs.filter(Boolean), ...finRonda(A, B, campo)];
  }
  // IA en 2 contra 2: elige ataque y hueco objetivo. Prefiere rematar y donde más daño hace, pero no siempre.
  function decidir(c, rivales, campo) {
    const op = rivales.map((r, i) => ({ r, i })).filter(o => o.r && o.r.vida > 0).map(({ r, i }) => {
      const ataque = intencion(c, r, campo), d = dano(c, r, ataque, campo, { azar: false });
      return { ataque, objetivo: i, valor: d >= r.vida ? 2 : d / r.vida };
    }).sort((x, y) => y.valor - x.valor);
    if (!op.length) return null;
    const { ataque, objetivo } = op[op.length > 1 && rnd() < C.iaDespiste ? 1 : 0];
    return { c, ataque, objetivo };
  }
  // IA salvaje: elige antes de que corra el timer y se enseña al jugador como intención.
  function intencion(c, rival, campo) {
    // Tiene en cuenta los tipos: nunca usa un ataque al que el rival es inmune y evita los poco eficaces.
    const L = legales(c), ef = a => D.ataques[a].categoria === 'estado' || D.ataques[a].contraataca ? 1 : mult(D.ataques[a].tipo, rival.tipos);
    const si = (a, p) => L.includes(a) && rnd() < p * (ef(a) >= 1 ? 1 : ef(a));
    if (si('cometa', c.carga >= 4 ? .9 : c.carga === 3 ? .5 : 0)) return 'cometa';
    if (si('llamarada', rival.quema ? .3 : .85)) return 'llamarada';
    if (si('destello', campo.oscuras ? .95 : c.carga >= 3 ? .5 : .35)) return 'destello';
    if (si('apagon', !c.esquiva && !campo.oscuras ? .7 : 0)) return 'apagon';
    if (si('almena', c.muro ? 0 : c.vida < c.vidaMax * .75 ? .55 : .3)) return 'almena';
    if (si('derrumbe', c.vida < c.vidaMax * .6 ? .9 : .6)) return 'derrumbe';
    const estado = rival.quema || rival.veneno;
    if (si('coro', c.muro ? 0 : c.vida < c.vidaMax * .75 ? .5 : .25)) return 'coro';
    if (si('siega', c.vida < c.vidaMax * .6 ? .9 : .6)) return 'siega';
    if (si('hervor', estado ? .95 : .3)) return 'hervor';
    if (si('caldo_espeso', rival.veneno ? .25 : .85)) return 'caldo_espeso';
    if (si('marejada', c.racha || c.ultimo === 'marejada' ? .85 : .55)) return 'marejada';
    if (si('tapazo', rival.carga ? .75 : .3)) return 'tapazo';
    if (si('juramento', .35)) return 'juramento';
    if (si('estocada_helada', .8)) return 'estocada_helada';
    if (si('tormenta', c.tormenta ? 0 : .7)) return 'tormenta';
    if (si('chispazo', .8)) return 'chispazo';
    if (si('fractura', c.def > c.defBase * .7 || rival.muro ? .6 : .3)) return 'fractura';
    if (si('rodar', .75)) return 'rodar';
    if (si('tachon', rival.bloqueoRondas ? .3 : .6)) return 'tachon';
    if (si('pasar_pagina', rival.ultimo && rival.ultimo !== 'golpe' ? .85 : .1)) return 'pasar_pagina';
    // Ataques sin regla propia: se decide por sus efectos.
    for (const a of L.filter(x => D.ataques[x].ia !== false && !CON_REGLA.has(x)).sort(() => rnd() - .5)) {
      const x = D.ataques[a], falta = 1 - c.vida / c.vidaMax;
      const p = x.categoria === 'estado'
        ? (x.cura ? (falta > .3 ? .7 : 0) : x.anima ? (c.animo ? 0 : .4) : x.daCarga ? (c.carga < 3 ? .35 : 0) : x.muroPct ? (c.muro ? 0 : .35) : x.oscurece ? (campo.oscuras ? 0 : .5) : .3)
        : x.retraso ? (c.tormenta ? 0 : .6) : x.quema && rival.quema || x.envenena && rival.veneno ? .35 : x.multOscuras && campo.oscuras ? .9 : x.contraataca ? .3 : .65;
      if (si(a, p)) return a;
    }
    return 'golpe';
  }
  const CON_REGLA = new Set(['golpe', 'cometa', 'llamarada', 'destello', 'apagon', 'almena', 'derrumbe', 'coro', 'siega', 'hervor', 'caldo_espeso', 'marejada', 'tapazo', 'juramento', 'estocada_helada', 'tormenta', 'chispazo', 'fractura', 'rodar', 'tachon', 'pasar_pagina']);
  // Porcentaje exacto que enseña el farol. Con la vida entera es 0: basta con haberle quitado algo de vida.
  // Las criaturas de entrenador y el jefe nunca se capturan. Con vida 0 es la "última luz": un único farol tras vencer.
  function probCaptura(c, campo) {
    const K = D.captura;
    if (c.jefe || c.entrenador || c.vida >= c.vidaMax) return 0;
    const r = D.criaturas[c.id].rareza === 'rara' ? 'rara' : 'comun';
    if (c.vida <= 0) return K.ultimaLuz[r];
    const perdida = 100 * (1 - c.vida / c.vidaMax);
    return Math.min(K.tope, Math.round(K.base[r] + perdida * K.porPuntoDeVida + (c.quema || c.veneno || campo.oscuras ? K.bonusEstado : 0)));
  }
  // ---- Interfaz por huecos para el juego. b = {campo, lados: [[jugador0, jugador1], [rival0, rival1]]}; un hueco puede ser null.
  const batalla = (jug, riv) => ({ campo: campo(), lados: [[...jug], [...riv]] });
  const sitio = (b, c) => { for (const lado of [0, 1]) { const hueco = b.lados[lado].indexOf(c); if (hueco >= 0) return { lado, hueco }; } return {}; };
  const plano = (b, { c, ...g }) => ({ ...sitio(b, c), ...g });
  // Ataques de los rivales para la ronda, por hueco: {ataque, objetivo} o null.
  const intenciones = b => b.lados[1].map(c => {
    if (!c || c.vida <= 0) return null;
    const { ataque, objetivo } = decidir(c, b.lados[0], b.campo) ?? {};
    return ataque ? { ataque, objetivo } : null;
  });
  // acciones: [{lado, hueco, ataque, objetivo}]. Llamar una vez por ronda, después de cambios y farol: fija también qué anuncia cada criatura.
  const orden = (b, acciones) => {
    for (const c of b.lados.flat()) if (c) c.eleccion = null;
    const L = acciones.map(x => ({ c: b.lados[x.lado][x.hueco], ataque: x.ataque, x })).filter(o => o.c && o.c.vida > 0);
    for (const o of L) o.c.eleccion = o.ataque;
    return ordenar(L).map(o => o.x);
  };
  const actuarEn = (b, { lado, hueco, ataque, objetivo }) => {
    const c = b.lados[lado][hueco], otro = b.lados[1 - lado];
    if (!c) return null;
    const ev = actuar(c, otro[objetivo], ataque, b.campo, { rivales: otro, aliados: b.lados[lado] });
    return ev && { lado, hueco, ataque: ev.ataque, copiado: ev.copiado, golpes: ev.golpes.map(g => plano(b, g)), muro: ev.muro, oscurece: ev.oscurece, efectos: ev.efectos.map(g => plano(b, g)) };
  };
  // La tormenta da un evento por criatura alcanzada, con {de: {lado, hueco}}.
  const cerrar = b => finRonda(b.lados[0], b.lados[1], b.campo).flatMap(e => e.golpes
    ? e.golpes.map(g => ({ tipo: e.tipo, ataque: e.ataque, de: sitio(b, e.c), ...plano(b, g) }))
    : [e.c ? plano(b, e) : e]);
  // Daño sin azar por hueco, para los botones. No cambia nada. Pasar página se prevé con el último ataque del objetivo.
  const prever = (b, { lado, hueco, ataque, objetivo }) => {
    const c = b.lados[lado][hueco], otro = b.lados[1 - lado], viva = x => x && x.vida > 0;
    let a = D.ataques[ataque], id = ataque, op = {};
    const def = otro.find(x => viva(x) && x.provoca) ?? (viva(otro[objetivo]) ? otro[objetivo] : otro.find(viva));
    if (!c || !def) return [];
    if (a.copia) { const u = def.ultimo; id = u && !D.ataques[u].copia ? u : 'golpe'; a = D.ataques[id]; op.carga = C.copiaCargas; }
    if (a.categoria === 'estado' || a.contraataca) return [];
    const blancos = a.alcance === 'area' ? otro.filter(viva) : [def], tipo = a.tipo === 'propio' ? c.tipoGolpe : a.tipo;
    const quien = a.potenciaPorRepetir ? { ...c, racha: c.ultimo === id ? c.racha + 1 : 0 } : c;
    return blancos.map(x => ({ ...sitio(b, x), dano: (a.golpes ?? 1) * dano(quien, x, id, b.campo, { ...op, azar: false, area: blancos.length > 1 ? C.multArea : 1 }), mult: mult(tipo, x.tipos) }));
  };
  return { batalla, intenciones, orden, actuar: actuarEn, finRonda: cerrar, prever, ordenar, decidir, mult, tirarGenes, factorGenes, crear, entrar, coste, puede, legales, campo, dano, ronda, intencion, probCaptura,
    nucleo: { actuar, finRonda } };
}

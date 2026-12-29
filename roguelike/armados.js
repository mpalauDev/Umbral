import { activa, disponible } from './rasgos.js';

export function registraDuelo(g, r, b, { tr, cap }) {
  const gana = r.why === 'win', R = g.run;
  R.invictos = gana && !b.huboBaja ? (R.invictos || 0) + 1 : 0;
  if (!gana) return;
  if (tr) g.anota('rivales');
  if (cap) g.anota('elites');
  if (g.team.filter(c => c.vida > 0).length === 1) g.anota('solitario');
  if (R.invictos > (g.meta.hitos?.invicto || 0))
    g.anota('invicto', R.invictos - (g.meta.hitos?.invicto || 0));
}

async function elegir(g, q, lista, texto) {
  const botones = lista.map((c,i) => `<button class="go" data-v="${i}" data-k="${i+1}">${g.D.criaturas[c.id].nombre} · Nv. ${c.nivel}</button>`).join('');
  const i = await g.ui.modal(`<h2>${q.nombre}</h2><p>${texto}</p>${botones}<button class="go" data-v="-1" data-k="Escape">Reservar habilidad</button>`);
  return lista[i];
}

export async function regreso(g) {
  const q = disponible(g.run, 'regreso');
  if (!q) return;
  const caidas = g.team.filter(c => c.vida <= 0);
  if (!caidas.length) return;
  const c = await elegir(g,q,caidas,'Revive con un 25% de vida. Un uso por partida.');
  if (c && activa(g, 'regreso')) c.vida = Math.max(1, Math.round(c.vidaMax * q.valor));
}

export async function hurto(g, rivales) {
  const q = disponible(g.run, 'hurto');
  if (!q || !rivales.length) return;
  const c = await elegir(g,q,rivales,'Elige una criatura. Las familias repetidas se fusionan. Un uso por partida.');
  if (!c) return;
  const j = g.run.dos ? 0 : undefined, equipo = g.suyas(j);
  const datos = { naturaleza:c.naturaleza, ataques:[...c.ataques] };
  const n = g.mio(c.id,c.nivel,datos);
  n.j = j;
  let sitio;
  if (equipo.length >= g.cupo && !equipo.some(t => g.prog.base(t.id) === g.prog.base(c.id))) {
    sitio = +await g.ui.replace(n,equipo);
    if (!equipo[sitio]) return;
  }
  if (activa(g,'hurto')) await g.join(n, { n, sitio });
}

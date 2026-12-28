// Puente con UmbralAudio (el sonido del hilo de música). Si no ha cargado, el juego sigue en silencio.
const A = () => window.UmbralAudio, safe = f => { try { return f(); } catch { /* sin sonido */ } };
const MAP = { capturar: ['captura_lanzar'], atrapa: ['captura_atrapa'], sacudida: ['captura_sacudida'], captura_mal: ['captura_fallo'], ko: ['debilitado'], muro: ['almena_bloqueo'], muro_roto: ['almena_bloqueo', .7], cambio: ['invocar'], jefe_carga: ['potenciar', .6], reliquia: ['mejora'], jarra: ['golpe', 1.7, .5],
  marejada: ['llamarada', .6], tapazo: ['almena_bloqueo', 1.2], caldo_espeso: ['debilitar_stat'], hervor: ['llamarada', .85], estocada_helada: ['fallo', 1.3], juramento: ['potenciar'], chispazo: ['destello', 1.5], tormenta: ['apagon', .8], rodar: ['derrumbe', 1.3], fractura: ['destello', .8], pasar_pagina: ['ui_mover'], tachon: ['fallo', .8], siega: ['fallo', .6], coro: ['almena'] };
const SKIP = new Set(['captura_ok', 'huida', 'tic']);
export const load = f => { const s = document.createElement('script'); s.src = 'audio/umbral-audio.js'; s.async = true; s.onload = () => { safe(() => A().load()); f?.(); }; document.head.append(s); };
export const snd = (n, o = {}) => safe(() => { if (SKIP.has(n) || !A()) return; const m = MAP[n]; return m ? A().play(m[0], { ...o, rate: (o.rate || 1) * (m[1] || 1), gain: (o.gain ?? 1) * (m[2] ?? 1) }) : A().play(n, o); });
export const unlock = () => safe(() => A()?.unlock());
export const music = n => safe(() => A()?.music(n));
export const enterCombat = o => safe(() => A()?.enterCombat(o));
// Tras una captura la música calla: la fanfarria la pone la escena, que al acabar llama a vuelveMusica
export const endCombat = w => safe(() => { if (w !== 'captura') return A()?.endCombat(w); setDanger(false); A()?.timerStop(); setDark(false); A()?.music(null, { fade: .35 }); });
export const callaMusica = () => safe(() => A()?.music(null, { fade: .35 }));
export const vuelveMusica = () => safe(() => A()?.music('exploracion', { fade: 1.6 }));
export const setDark = v => safe(() => A()?.setDark(v));
export const setDanger = v => safe(() => A()?.setDanger(v));
let mudo = false;
export const callado = () => mudo;
export const mute = m => { mudo = !!m; safe(() => A()?.mute(m)); };
// Volumen de 'master', 'music' o 'sfx', de 0 a 1. Sin v, lo devuelve. Mientras el audio no ha cargado, se apunta donde él lo leerá al llegar
export const volumen = (k, v) => safe(() => {
  if (A()) return A().volume(k, v); const q = { master: 1, music: .8, sfx: .9, ...JSON.parse(localStorage.getItem('umbral-audio') || '{}') };
  if (v == null) return q[k]; q[k] = Math.max(0, Math.min(1, v)); localStorage.setItem('umbral-audio', JSON.stringify(q));
});

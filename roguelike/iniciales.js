// Con qué criatura se empieza: las de siempre y las que se abren al llegar a otro mundo. Sin gráficos ni nombres propios.
// D.reparto (contenido/proyeccion.js): iniciales, las de siempre; luego, { id de mundo: [ids] }, las que abre cada mundo ("starters" y "later_starters" en game.json).
// Un mundo cuenta como pisado si se ha contado su historia (meta.mundos) o si la mejor partida llegó a una de sus plantas
export const pisado = (D, meta, mundo) => !!meta.mundos?.[mundo] || (n => !!n && `mundo_${n}` === mundo)(D.plantas?.[(meta.marca?.planta || 0) - 1]?.mundo);
export const todas = D => [...D.reparto.iniciales, ...Object.values(D.reparto.luego).flat()];
// El mundo que abre a esta criatura, o null si está abierta desde el principio
export const mundoDe = (D, id) => Object.keys(D.reparto.luego).find(m => D.reparto.luego[m].includes(id)) ?? null;
export const abierta = (D, meta, id) => { const m = mundoDe(D, id); return m ? pisado(D, meta, m) : D.reparto.iniciales.includes(id); };
// Con cuáles se baja: una por jugador. Se respetan las que ya estaban elegidas y siguen abiertas
export const elegidas = (D, meta, cuantas) => [...new Set([...(meta.starters || []), ...D.reparto.porDefecto, ...todas(D)])].filter(id => D.criaturas[id] && abierta(D, meta, id)).slice(0, cuantas);

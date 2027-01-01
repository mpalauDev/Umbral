// Arte del menú: iconos de 16x16, el cuaderno y el mapa isométrico. Todo se dibuja en lienzos a baja resolución.
import { noise } from '../nucleo/util.js';
import { MAPAS } from '../escenario/estilos.js';

const PAL = { k: '#1a0d20', r: '#7a2c34', R: '#c0503e', o: '#a04c24', O: '#e8863a', y: '#ffc04a', Y: '#ffe89a', w: '#fffaf0', b: '#4e2c22', B: '#8a5634', n: '#c08a54', N: '#ecc890', g: '#2e5a3c', G: '#5a9a4c', l: '#a8dc62', c: '#1c5a68', C: '#38a4a2', a: '#8af0dc', p: '#38225c', P: '#6e48a0', v: '#b48ce4', s: '#322c44', S: '#6c6684', t: '#b0aec6', T: '#eceaf6', e: '#a03058', E: '#f07898' };
// Sin contorno: se añade solo al pintar
const S = {
  mochila: '....nnnnnn....|....n....n....|..BBBBBBBBBB..|.BNnnnnnnnnnB.|.BNnnnnnnnnbB.|.BBBBByyBBBBB.|.bnnnbYybnnnb.|bBnnnnyynnnnBb|bBnBBBBBBBBnBb|bBnBNnnnnnBnBb|bBnBnnnnnbBnBb|bBnBbbbbbbBnBb|.bnnnnnnnnnnb.|.bbbbbbbbbbbb.',
  mapa: 'NNNN.....NNNNN|NGGNnnnnnNNNNN|NGNNnnnnnNNNNN|NNNNnnnnnRNNRN|NNNNnnrnrNRRNN|NNNrnrnnnNRRNN|NNrNnnnnnRNNRN|NrNNnnnnnNNNNN|NNNNnnnnnNNCCN|NNNNnCCnnNCCCN|NNNNCCCnnNNNNN|BBBBnnnnnBBBBB|....BBBBB.....',
  equipo: '.....y........|....yO...y....|....OO..yO....|..y.OOO.OO....|..OOOOOOOOO...|.OOyyyyyyOOO..|.OyYYYYYYyOO..|OOyYkYYkYyOOO.|OOyYkYYkYyOOO.|OOyYYYYYYyOOO.|.OOyYkkYyOOO..|.oOOyyyyOOOo..|..ooOOOOOoo...|....ooooo.....',
  mejoras: '.....yyyy.....|...yyOOOOyy...|..yOaaaaaaOy..|.yOawaaaaCCOy.|.yOwaaaaCCCOy.|yOaaaaaaCCCcOy|yOaaaaaCCCccOy|yOaaaaCCCcccOy|yOCaaCCCccccOy|.yOCCCCccccOy.|.yOCCCcccccOy.|..yOCcccccOy..|...yyOOOOyy...|.....yyyy.....',
  umbrario: '.PPPPPPPPPPP..|PvvvvvvvvvvPN.|PvPPPPPPPPPPNN|PvPPyyyyyPPPNN|PvPyYYYYYyPPNN|PvyYYkkkYYyPNN|PvyYYkwkYYyPNN|PvyYYkkkYYyPNN|PvPyYYYYYyPPNN|PvPPyyyyyPPPNN|PvPPPPPPPPPPNN|pPPPPPPPPPPpNN|pNNNNNNNNNNNNn|.pppppppppppp.',
  misiones: '.NNNNNNNNNNN..|NNnnnnnnnnnNN.|nnNNNNRRNNNNn.|..NNNNRRNNNN..|..NnnNRRNnnN..|..NNNNRRNNNN..|..NNNNRRNNNN..|..NNNNNNNNNN..|..NnnNRRNnnN..|..NNNNRRNNNN..|..NNNNNNNNNNNN|.nNNNNNNNNNNnn|..nnnnnnnnnnn.',
  farol: '.....tttt.....|....S....S....|.....StTS.....|...SSttTTSS...|..SStttttSSs..|...saaaaaas...|...tCawwaCt...|...tCawwaCt...|...tCawwaCt...|...tcCaaCct...|...tccCCcct...|..SStttttSSs..|..sSSSSSSSSs..',
  bola_1: '.....nnnn.....|...nnnnnnnn...|..nnnnnnnnnn..|.nnNNNnnnnnBB.|.nnNNNnnnnBBy.|nnnnnnnnnByyyy|nnnnnnnnyyyBBb|nnnnnYyyyBBBbb|nnnYYYyBBBBbbb|.YYYYBBBBBbbb.|.YnnBBBBBbbbb.|..nBBBBBbbbb..|...BBBBbbbb...|.....Bbbb.....',
  bola_2: '.....OOOO.....|...OOOOOOOO...|..OOOOOOOOOO..|.OOYYYOOOOOoo.|.OOYYYOOOOooa.|OOOOOOOOOoaaaa|OOOOOOOOaaaoor|OOOOOwaaaooorr|OOOwwwaoooorrr|.wwwwooooorrr.|.wOOooooorrrr.|..Oooooorrrr..|...oooorrrr...|.....orrr.....',
  bola_3: '.....TTTT.....|...TTTTTTTT...|..TTTTTTTTaa..|.TTwwwTTaaaat.|.TTwwwaaaTttt.|TTTTaaaTTttttt|TaaaaTTwwtttta|aaaTTTwwtttaaa|aTTTTTwttaaass|.TTTTtaaaasss.|.TTTaaaatssss.|..aaatttssss..|...ttttssss...|.....tsss.....',
  bola_4: '.....YYYY.....|...YYYYYYYY...|..YYYYYYYYYY..|.YYwwwvvYYYyy.|.YYwwwvvYYyyy.|YYYYYvvvvyyyyy|YYYvvvwwvvvyyO|YYYvvvwwvvvyOO|YYYYYvvvvyyOOO|.YYYYyvvyyOOO.|.YYYyyvvyOOOO.|..YyyyyyOOOO..|...yyyyOOOO...|.....yOOO.....',
  ceniza: '..............|..............|..............|......tT......|.....tTTt.....|....tTTTSt....|...tTTtttSS...|..ttTtttSSSs..|.tTttOttSSSSs.|ttttOyOtSSSsss|sSSSsOsSSSssss|.ssssssssssss.',
  unguento: '...BBBBBBBB...|..BNnnnnnnBb..|..BBBBBBBBBb..|...tttttttt...|..tTlllllGGt..|.tTlllllGGGSt.|.tTlYlllGGGSt.|.tTllllGGGgSt.|.tlNNNNNNNNSt.|.tlNNgGgNNNSt.|.tlNNNgNNNNSt.|.tlNNNNNNNNSt.|..tGGGGGgggt..|...tttttttt...',
  mecha: '.......y......|......yY......|......OYy.....|.....OyYO.....|.....oOOo.....|......NN......|......Nn......|...NNNNnnn....|..NNnnnnnnB...|.NNnNNNNnnnB..|.NnNNnnnNnnB..|.NnnnnnnnnnB..|..BnnnnnnBB...|...BBBBBBB....',
  caldo: '....T...T.....|....T...T.....|.....T...T....|..............|..OOOOOOOOOO..|.OyylyyOyyylO.|bOyOyyyyGyyyOb|bBOOOOOOOOOOBb|.bBNnnnnnnBBb.|.bBNnnnnnnBBb.|..bBnnnnBBBb..|...bbBBBBbb...|....bbbbbb....',
  piedra_genio: '......vvv.....|....vvwvPP....|...vwvvPPPP...|..vvvvPPPPPP..|..vvaaaaaPPp..|.vvvaPPPaPPpp.|.vvvPPaaPPPpp.|.vvPPPaPPPppp.|.vPPPPPPPPppp.|.vPPPPaPPPppp.|..PPPPPPPppp..|..pPPPPppppp..|....pppppp....',
  ascua_viva: '.....y........|.......O......|....sSSs......|..sSSSOSSs....|.sSSOyOSSSss..|.SSOyYyOSSSss.|sSOyYwYyOSOyOs|sSSOyYyOSOyYOs|sSSSOyOSSSOOss|.sSOSOSSOSSss.|.ssOyOSOyOsss.|..ssOsssOsss..|....ssssss....',
  carbon_negro: '.....SSS......|...SSttSSs....|..SStTSSSss...|.SStTSSSSsss..|.SSSSSSSssss..|SSSSSSssssOsss|SSSSSssssOyOss|SSSSssssOyYyOs|SSSssssssOyOss|.SssssssssOss.|.sssssssssss..|..sssssssss...|....sssss.....',
  noche_cerrada: '....vvvv......|..vvvPP.......|.vvvP.....Y...|.vvP..........|vvvP....Y.....|vvvP..........|vvvP........Y.|vvvPP.........|.vvvPP.....P..|.vvvvPPPPPPP..|..PvvvvvPPP...|...PPPPPPP....',
  lente_rajada: '....yyyyy.....|...yaaaaay....|..yawaakaay...|.yawaakaaaCy..|.yaaakaaaaCy..|.yaaaakkaaCy..|.yaaaaakaaCy..|.yaaaakaaCCy..|..yaakaaCCy...|...yaaCCCyBB..|....yyyyy.BBB.|...........BBB|............BB',
  argamasa: 'RRRRrtRRRRRRr.|RRRRrtRRRRRRr.|rrrrrtrrrrrrr.|tttttttttttttt|RRRRRRRrtRRRRr|RRRRRRRrtRRRRr|rrrrrrrrtrrrrr|tttttttttttttt|RRRRrtRRRRRRr.|RRRRrtRRRRRRr.|rrrrrtrrrrrrr.',
  grieta_antigua: '...nnnnnnn....|..nNNNnynnnB..|.nNNNnyYnnnBB.|.nNNnnyynnnBB.|nNNnnyYynnnnBB|nNnnnnyYynnnBB|nNnnnnnyYynnBB|nnnnnnyYynnnBB|nnnnnyYynnnBBB|.nnnnyYynnBBB.|.nnnnnyYynBBB.|..nnnnnyynBB..|...BBBBBBBB...',
  mecha_corta: '......y.......|.....yY.......|.....YwO......|.....OyO......|......k.......|...TTTTTTT....|..TTNNNNNNt...|..TNTTTTTnt...|..TTTNTTtnt...|..TNTTTTtnt...|..TTTTTTtnt...|.BTTTTTTtntB..|BBBBBBBBBBBBB.|.bbbbbbbbbbb..',
  vendas_de_musgo: '.....TTTTTT...|...TTTNNNTTt..|..TTNNnnnNTTt.|..TNnGGGGnNTt.|.TTNnGllGnNTt.|.TTNnGllGnNTt.|.TTNnGGGGnNTt.|..TNNnnnnNTTt.|..TTNNNNNTTt..|...tTTTTTTTt..|.....TTTTTTTTT|.......tNNNNTT|.........ttttt',
  relevo: '...aa.........|..aaa.........|.aaaaaaaaaaa..|aaaaaaaaaaaac.|.CCaaCCCCCCcc.|..Caa.........|...CC.....O...|..........OO..|.yyyyyyyyyyyO.|.OOOOOOOOOOOOo|..oooooooOOOo.|..........OOo.|..........Oo..',
  reloj_de_arena: 'yyyyyyyyyyy|.OOOOOOOOO.|.taaaaaaat.|.taNNNNNat.|..taNNNat..|...taNat...|....tNt....|...taNat...|..taaNaat..|.taaNNNaat.|.taNNNNNat.|.OOOOOOOOO.|yyyyyyyyyyy',
  vitrina: '..yyyyyyyyyy..|..yaaaaaaaay..|..yawaaaaaay..|..yaaaeeaaay..|..yaaeEEeaay..|..yaaeEEeaay..|..yaaaeeaaay..|..yaaaaaaaCy..|..yyyyyyyyyy..|.BBnnnnnnnnBB.|.BnnnnnnnnnnB.|.Bbbbbbbbbbbb.',
  jefe: '.....tttt.....|...ttttttTt...|..tttttttTTt..|.SttttttttTtt.|.SttttttttTtt.|.StkkkttkkkTt.|.StkRkttkRkTt.|.StkkkttkkktS.|..SttttttttS..|...SttkkttS...|...SkttttkS...|...StktktkS...|....SSSSSS....'
};
S.farol_de_repuesto = S.farol_extra = S.bola_2; S.volver_a_elegir = S.relevo; S.reliquia_inicial = S.mejoras; S.pulso_firme = S.umbrario;
const memo = {};
// Iconos que trae un mod (iconos/<id>.png): mandan sobre los dibujados aquí
const suyos = {}; export const registraArte = L => Object.assign(suyos, L);
export const tieneSuyo = id => !!suyos[id], dibujoDe = o => suyos[o?.id] ? o.id : o?.dibujo || o?.id;
export const hayArte = id => !!S[id] || !!suyos[id];
export function arte(id, s = 3, cls = '') {
  if (suyos[id]) return `<img class="art suyo ${cls}" alt="" src="${suyos[id]}" style="--s:${s}">`;
  if (!memo[id]) {
    const R = (S[id] || S.mejoras).split('|'), w = R[0].length, h = R.length, c = document.createElement('canvas'); c.width = c.height = 16; const x = c.getContext('2d'), ox = (16 - w) >> 1, oy = (16 - h) >> 1;
    x.fillStyle = PAL.k; R.forEach((l, j) => [...l].forEach((q, i) => { if (q !== '.') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) x.fillRect(ox + i + a, oy + j + b, 1, 1); }));
    R.forEach((l, j) => [...l].forEach((q, i) => { if (q !== '.') { x.fillStyle = PAL[q]; x.fillRect(ox + i, oy + j, 1, 1); } })); memo[id] = c.toDataURL();
  }
  return `<img class="art ${cls}" alt="" src="${memo[id]}" style="--s:${s}">`;
}

const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], bay = (x, y) => (BAY[(x & 3) + (y & 3) * 4] + .5) / 16;
const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAPER = ['#a87850', '#c4986a', '#d8b482', '#e6c898', '#f0d8ac'].map(rgb), LEATHER = ['#2a1024', '#40182e', '#5a2234', '#74303a', '#94463e'].map(rgb), BRASS = ['#5a3018', '#a06428', '#dc9c3c', '#ffdc7c'].map(rgb);
// v (0..1) sobre una rampa, con tramado ordenado entre un tono y el siguiente
const pick = (R, v, x, y) => { const k = Math.max(0, Math.min(R.length - 1.001, v * (R.length - 1))), i = k | 0; return R[k - i > bay(x, y) ? i + 1 : i]; };
export function papel(x, y) { return .69 + (noise(x * .045, y * .045, 3) - .5) * .26 + (noise(x * .6, y * .22, 8) - .5) * .2; }

// El cuaderno: tapa de cuero cosida, cantoneras de latón, cantos de hojas y una o dos páginas
export function libro(cv, w, h, doble) {
  cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), D = im.data, put = (i, j, c, a = 255) => { const o = (j * w + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = a; };
  const m = 6, l = m, t = m, r = w - m, b = h - m - 2, mid = w >> 1, cut = (i, j, X0, Y0, X1, Y1, k) => { const dx = Math.min(i - X0, X1 - 1 - i), dy = Math.min(j - Y0, Y1 - 1 - j); return dx < 0 || dy < 0 || dx + dy < k; };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (cut(i, j, 0, 0, w, h, 4)) continue;
    const ex = Math.min(i, w - 1 - i), ey = Math.min(j, h - 1 - j), e = Math.min(ex, ey);
    // tapa
    let c = e < 1 || cut(i, j, 1, 1, w - 1, h - 1, 4) ? LEATHER[0] : pick(LEATHER, (j < 2 ? .85 : j > h - 4 ? .2 : .52) + (noise(i * .3, j * .3, 1) - .5) * .5, i, j);
    if (e === 3 && ((ex === 3 ? j : i) % 5) < 3) c = [232, 178, 112];
    // cantoneras
    if (ex + ey < 17 && e >= 1) { const q = ex + ey; c = q > 14 ? BRASS[0] : e === 1 ? BRASS[3] : pick(BRASS, .62 - q * .02 + (noise(i * .5, j * .5) - .5) * .35, i, j); if (ex + ey >= 9 && ex + ey < 13 && Math.abs(ex - ey) < 2) c = BRASS[q > 10 ? 0 : 3]; }
    // hojas
    if (!cut(i, j, l, t, r, b + 2, 1)) {
      const d = doble ? Math.abs(i - mid) : 99, side = Math.min(i - l, r - 1 - i), inPage = side >= 3 && j < b - 2 && j > t;
      if (!inPage) c = (side < 3 ? side : j >= b - 2 ? b + 1 - j : 1) % 2 ? PAPER[0] : PAPER[2];
      else { let v = papel(i, j); v -= Math.max(0, 1 - (side - 3) / 7) * .3 + Math.max(0, 1 - (j - t) / 5) * .16 + Math.max(0, 1 - (b - 3 - j) / 7) * .3; if (doble) v += d < 1 ? -.9 : d < 13 ? -.62 * (1 - d / 13) ** 1.4 : d < 30 ? .12 * (1 - (d - 13) / 17) : 0; c = pick(PAPER, v, i, j); if (d < 1) c = [92, 50, 44]; }
    }
    put(i, j, c);
  }
  x.putImageData(im, 0, 0);
}

// El fondo de una ficha: penumbra del color de sus tipos, un foco de farol y el suelo donde se apoya la criatura. Se dibuja una vez por pareja de colores
const fondos = {};
export function escena(a, b = a, w = 210, h = 60) {
  const k = [a, b, w, h].join(); if (fondos[k]) return fondos[k]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const x = cv.getContext('2d'), im = x.createImageData(w, h), D = im.data, N = [22, 12, 32], mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t), A = rgb(a), C = rgb(b), rampa = c => [.06, .2, .36, .54, .76].map(t => mix(N, c, t)), RA = rampa(A), RB = rampa(C), fx = w - 38, fy = h - 8;
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const dx = (i + .5 - fx) / 32, dy = (j + .5 - fy) / 6, suelo = dx * dx + dy * dy, luz = Math.max(0, 1 - Math.hypot((i - fx) / 62, (j - h * .5) / 44)), rayo = Math.max(0, 1 - Math.abs((i - fx) - (j - h) * .5) / 26) * .16; let v = .14 + luz * .5 + rayo * (1 - j / h) + (noise(i * .07, j * .11, 4) - .5) * .22;
    if (suelo < 1) v = suelo < .62 ? .86 : .66; else if (j > fy - 3) v -= .1; if (((i * 73 + j * 151) % 397) === 0 && j < h - 14) v += .45;
    const c = pick(i + bay(i, j) * 40 < w * .42 ? RB : RA, Math.max(0, Math.min(1, v)), i, j), o = (j * w + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  x.putImageData(im, 0, 0); return fondos[k] = cv.toDataURL();
}

// ---------- mapa isométrico
const INK = [52, 24, 40], GRIS = ['#8a6248', '#b08860', '#c8a274'];
const casillas = s => s.celdas || (() => { const L = []; for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) L.push([s.x + i, s.y + j]); return L; })();
export function centro(s) { const L = casillas(s); let a = 0, b = 0; for (const [x, y] of L) { a += x + .5; b += y + .5; } return [a / L.length, b / L.length]; }
// salas: [{ id, x, y, w, h, celdas?, tema, estado: 'actual'|'visitada'|'conocida' }], enlaces: [{ a, b, celdas? }]. umax: píxeles por casilla como mucho.
// Devuelve qué sala hay en un píxel y dónde cae el centro de cada una.
export function mapa(cv, w, h, salas, enlaces, sel, { pad = 14, umax = 24, fondo, arriba = false } = {}) {
  cv.width = w; cv.height = h; const x = cv.getContext('2d'); x.clearRect(0, 0, w, h); if (!salas.length) return null;
  const by = Object.fromEntries(salas.map(s => [s.id, s])), CS = salas.map(casillas), oculto = e => by[e.a].estado === 'conocida' || by[e.b].estado === 'conocida', E = enlaces.filter(e => by[e.a] && by[e.b]);
  let gx = 1e9, gy = 1e9, gX = -1e9, gY = -1e9, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
  const mide = (a, b) => { gx = Math.min(gx, a); gX = Math.max(gX, a); gy = Math.min(gy, b); gY = Math.max(gY, b); x0 = Math.min(x0, a - b - 1); x1 = Math.max(x1, a - b + 1); y0 = Math.min(y0, a + b); y1 = Math.max(y1, a + b + 2); };
  for (const L of CS) for (const [a, b] of L) mide(a, b); for (const e of E) for (const [a, b] of e.celdas || []) mide(a, b);
  const gw = gX - gx + 1, gh = gY - gy + 1, G = new Array(gw * gh), get = (a, b) => a < gx || b < gy || a > gX || b > gY ? undefined : G[(b - gy) * gw + a - gx];
  CS.forEach((L, n) => { for (const [a, b] of L) G[(b - gy) * gw + a - gx] = salas[n]; });
  const seg = []; for (const e of E) { const t = oculto(e) ? 'g' : 'c'; if (e.celdas) { for (const [a, b] of e.celdas) G[(b - gy) * gw + a - gx] ||= t; continue; } const [ax, ay] = centro(by[e.a]), [bx, by_] = centro(by[e.b]); for (const [p, q, r, s] of [[ax, ay, bx, ay], [bx, ay, bx, by_]]) seg.push([Math.min(p, r) - .17, Math.max(p, r) + .17, Math.min(q, s) - .17, Math.max(q, s) + .17, t]); }
  const u = Math.min(umax, (w - pad * 2) / (x1 - x0), (h - pad * 2 - 14) * 2 / (y1 - y0)), H = Math.round(Math.max(4, Math.min(8, u * .5))), cx = w / 2 - (x0 + x1) / 2 * u, cy = h / 2 + 3 - (y0 + y1) / 4 * u - (arriba ? Math.max(0, h / 2 - (y1 - y0) * u / 4 - 10) : 0);
  const to = (a, b) => [cx + (a - b) * u, cy + (a + b) * u / 2], inv = (i, j) => { const p = (i - cx) / u, q = (j - cy) * 2 / u; return [(p + q) / 2, (q - p) / 2]; };
  const at = (a, b) => { const g = get(Math.floor(a), Math.floor(b)); if (g) return g; for (const [p, r, q, t, k] of seg) if (a > p && a < r && b > q && b < t) return k; return null; };
  const im = x.createImageData(w, h), D = im.data, ids = new Array(w * h), put = (i, j, c, a = 255) => { const o = (j * w + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = a; };
  const T = {}; for (const k in MAPAS) T[k] = MAPAS[k].map(rgb); const gr = GRIS.map(rgb), key = new Array(w * h).fill('');
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const o = j * w + i; let hit = null, face = 0, K = 0;
    for (let d = 0; d <= H; d++) { const [a, b] = inv(i + .5, j + .5 + H - d), q = at(a, b); if (!q) continue; if (typeof q === 'string' ? d < H - 1 : q.estado === 'conocida' && d < H) continue; hit = q; if (d && typeof q !== 'string' && q.estado !== 'conocida') { face = at(a + 1.2 / u, b) !== q ? 2 : 1; } K = d; const c = [a, b]; ids[o] = typeof q === 'string' ? undefined : q.id;
      const R = q === 'c' || q === 'g' || q.estado === 'conocida' ? gr : T[q.tema] || Object.values(T)[0];
      if (q === 'c') put(i, j, pick(gr, .4, i, j)); else if (q === 'g') { if (bay(i, j) < .42) put(i, j, gr[0]); }
      else if (q.estado === 'conocida') { if (bay(i, j) < .3) put(i, j, gr[0]); }
      else if (face) put(i, j, face === 1 ? R[0].map(v => v * .82 | 0) : R[0].map(v => v * .58 | 0));
      else { const n = noise(c[0] * 3.1, c[1] * 3.1, 5), tile = ((c[0] * 3 % 1) < .1 || (c[1] * 3 % 1) < .1) && u > 11; put(i, j, pick(R, (q.id === sel ? .8 : .55) + (n - .5) * .5 - (tile ? .3 : 0), i, j)); }
      key[o] = typeof q === 'string' ? q : q.id + (face ? '|' : ''); break; }
  }
  // fondo(a, b): color [r, g, b, opacidad] de lo que hay donde no hay salas; en una isla, la tierra y el mar
  if (fondo) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!key[j * w + i]) { const c = fondo(...inv(i + .5, j + .5), bay(i, j), i, j); if (c) put(i, j, c, c[3]); }
  // sombra tramada sobre el papel y contorno a tinta
  const kind = o => key[o]; for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const o = j * w + i; if (kind(o)) continue; const N = [o - 1, o + 1, o - w, o + w], near = N.map(kind).find(v => v); if (near) { const s = by[near.replace('|', '')]; const dash = near === 'g' || s?.estado === 'conocida'; if (!dash || (i + j * 2) % 5 < 3) put(i, j, s && s.id === sel ? [178, 44, 40] : INK); } else { let sh = 0; for (let k = 2; k <= 4; k++) if (j >= k && kind(o - w * k) && !['g'].includes(kind(o - w * k)) && by[kind(o - w * k).replace('|', '')]?.estado !== 'conocida') sh = 1; if (sh && bay(i, j) < .5) put(i, j, [150, 104, 72]); } }
  x.putImageData(im, 0, 0);
  return { sala: (i, j) => { let o = (j | 0) * w + (i | 0); return ids[o]; }, pos: s => { const [a, b] = centro(s), [p, q] = to(a, b); return [Math.round(p), Math.round(q - (s.estado === 'conocida' ? 0 : H))]; }, u };
}

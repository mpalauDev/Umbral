# Dibuja a los vecinos de las misiones secundarias (roguelike/misiones.json, «gente»): entrenadores/sprites/vecino_*.png y su _accion.png.
# Uso: python3 herramientas/vecinos.py [carpeta de salida]    Necesita Pillow y numpy.
# Cada hoja son cuatro fotogramas de 64x64: respirar y parpadear en la normal; en la de acción, dos saludando y dos de alegría.
from pathlib import Path
import colorsys, sys
import numpy as np
from PIL import Image

N = 64
Y, X = np.mgrid[0:N, 0:N].astype(float) + .5
LUZ = np.array([-.5, -.68, .54])


def rampa(c):
    r, g, b = [int(c[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    h, s, v = colorsys.rgb_to_hsv(r, g, b)
    out = []
    for dv, ds, dh in [(.3, .1, .06), (.52, .12, .04), (.76, .06, .02), (1, 0, 0), (1.2, -.14, -.02)]:
        q = (h + (dh if .12 < h < .72 else -dh)) % 1
        out.append([round(z * 255) for z in colorsys.hsv_to_rgb(q, min(1, max(0, s + (ds if s > .03 else 0))), min(1, v * dv))])
    return out


class Lienzo:
    def __init__(self, dy=0):
        self.a = np.zeros((N, N, 4), np.uint8)
        self.dy = dy

    def pon(self, m, nx, ny, c, borde=True, plano=None):
        R = rampa(c)
        if borde:
            d = m.copy()
            for e, k in ((0, 1), (0, -1), (1, 1), (1, -1)):
                d |= np.roll(m, k, e)
            d &= ~m
            dentro = d & (self.a[..., 3] > 0)
            self.a[dentro] = R[0] + [255]
            self.a[d & ~dentro] = [30, 16, 34, 255]
        nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
        l = nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]
        t = np.digitize(l, [-.12, .28, .84]) + 1 if plano is None else np.full((N, N), plano)
        self.a[m] = np.dstack([np.array(R, np.uint8)[t], np.full((N, N), 255, np.uint8)])[m]

    def el(self, x, y, rx, ry, c, corte=None, **k):
        y += self.dy
        nx, ny = (X - x) / rx, (Y - y) / ry
        m = nx ** 2 + ny ** 2 <= 1
        if corte:
            m &= corte(X, Y - self.dy)
        self.pon(m, nx * .95, ny * .95, c, **k)

    def tra(self, x, y0, y1, a0, a1, c, **k):  # trapecio: cuerpo, falda, delantal
        y0 += self.dy
        y1 += self.dy
        t = np.clip((Y - y0) / (y1 - y0), 0, 1)
        w = a0 + (a1 - a0) * t
        self.pon((np.abs(X - x) <= w) & (Y >= y0) & (Y <= y1), np.clip((X - x) / w, -1, 1) * .85, (t - .45) * .55, c, **k)

    def cap(self, x0, y0, x1, y1, r, c, **k):  # brazo o palo
        y0 += self.dy
        y1 += self.dy
        dx, dy = x1 - x0, y1 - y0
        t = np.clip(((X - x0) * dx + (Y - y0) * dy) / max(.01, dx * dx + dy * dy), 0, 1)
        px, py = X - x0 - dx * t, Y - y0 - dy * t
        self.pon(np.hypot(px, py) <= r, np.clip(px / r, -1, 1) * .8, np.clip(py / r, -1, 1) * .8, c, **k)

    def px(self, L, c):
        c = [int(c[i:i + 2], 16) for i in (1, 3, 5)] + [255]
        for x, y in L:
            if 0 <= y + self.dy < N and 0 <= x < N:
                self.a[int(y + self.dy), int(x)] = c


def gorro(l, tipo, c, hx, hy):
    if tipo == 'paja':
        l.el(hx, hy - 5, 17, 5, c); l.el(hx, hy - 9, 9, 7, c, corte=lambda x, y: y < hy - 5); l.tra(hx, hy - 8, hy - 6, 9, 9, '#b8483c', borde=False)
    elif tipo == 'boina':
        l.el(hx + 1, hy - 8, 13, 5.5, c); l.px([(hx + 1, hy - 14), (hx + 1, hy - 15)], '#2a1a2e')
    elif tipo == 'casco':
        l.el(hx, hy - 4, 12.5, 10, c, corte=lambda x, y: y < hy - 4); l.tra(hx, hy - 5, hy - 3, 14, 14, c); l.el(hx - 4, hy - 9, 3.4, 3.4, '#fff0a0')
    elif tipo == 'panuelo':
        l.el(hx, hy - 3, 12.4, 10.5, c, corte=lambda x, y: y < hy - 3 + (x - hx) * .12); l.el(hx + 13, hy - 1, 3.5, 2.6, c)
    elif tipo == 'cocinero':
        l.tra(hx, hy - 11, hy - 4, 9, 10, c); l.el(hx - 6, hy - 13, 6, 4.6, c); l.el(hx + 6, hy - 13, 6, 4.6, c); l.el(hx, hy - 14, 7, 5, c)
    elif tipo == 'pico':
        for i in range(9):
            l.el(hx + i * .9, hy - 6 - i * 1.4, 10.5 - i * 1.05, 4, c, borde=i in (0, 8))
        l.el(hx, hy - 4, 15, 3.6, c)
    elif tipo == 'gorra':
        l.el(hx, hy - 4, 12, 9.5, c, corte=lambda x, y: y < hy - 3); l.el(hx - 11, hy - 3.5, 6.5, 2.3, c)
    elif tipo == 'capucha':
        l.el(hx + 1, hy - 1, 14, 13.5, c)
    elif tipo == 'lana':
        l.el(hx, hy - 4, 12.4, 10.5, c, corte=lambda x, y: y < hy - 4); l.tra(hx, hy - 6, hy - 3, 13, 13, '#f0e6d8'); l.el(hx, hy - 15, 3.4, 3.2, '#f0e6d8')
    elif tipo == 'flor':
        for dx, dy in ((0, -3), (3, 0), (0, 3), (-3, 0)):
            l.el(hx + 8 + dx, hy - 8 + dy, 2.4, 2.4, c)
        l.el(hx + 8, hy - 8, 1.8, 1.8, '#ffd84a')


def pelo(l, tipo, c, hx, hy, atras):
    if atras:
        if tipo == 'largo':
            l.el(hx + 1, hy + 5, 13.5, 14, c)
        elif tipo == 'trenzas':
            for s in (-1, 1):
                for k in range(4):
                    l.el(hx + s * (12 + k * .6), hy + 4 + k * 4.4, 3.2, 2.9, c)
        elif tipo == 'cola':
            l.el(hx + 14, hy + 1, 6, 5, c); l.el(hx + 17, hy + 8, 4, 6.5, c)
        elif tipo == 'afro':
            l.el(hx, hy - 3, 17, 15, c)
        elif tipo == 'mono':
            l.el(hx + 2, hy - 13, 6, 5, c)
        return
    if tipo == 'calvo':
        l.el(hx - 11, hy + 1, 3, 4.4, c); l.el(hx + 11, hy + 1, 3, 4.4, c); return
    if tipo == 'punta':
        for dx, dy in ((-8, -9), (-3, -13), (3, -13), (8, -10)):
            l.el(hx + dx, hy + dy, 4, 5.5, c)
    l.el(hx, hy - 1, 12.4, 11.6, c, corte=lambda x, y: (y < hy - 5 + np.abs(x - hx + 3) * .42) & (y < hy + 3))


def cosa(l, tipo, x, y):
    if tipo == 'cana':
        l.cap(x + 1, y + 6, x - 9, y - 32, .9, '#b88848'); l.cap(x - 9, y - 32, x - 11, y - 12, .4, '#e8f0ff', borde=False); l.el(x - 11, y - 11, 1.8, 1.8, '#e8503c'); l.el(x, y + 2, 2.6, 2.6, '#8890a8')
    elif tipo == 'pala':
        l.cap(x, y - 14, x, y + 9, 1.1, '#9a6a40'); l.el(x, y + 12, 4.2, 5, '#a8b0c8')
    elif tipo == 'cazo':
        l.cap(x, y + 3, x - 3, y - 11, 1.1, '#8a5a38'); l.el(x - 3, y - 13, 4, 3.4, '#c8ccd8')
    elif tipo == 'cuenco':
        l.el(x - 2, y + 1, 7, 5, '#c86a48', corte=lambda a, b: b > y); l.el(x - 2, y, 6, 1.8, '#8ad05a')
    elif tipo == 'saco':
        l.el(x + 2, y + 3, 7.5, 8, '#c8a068'); l.tra(x + 2, y - 7, y - 4, 3, 3, '#8a5a38')
    elif tipo == 'llave':
        l.cap(x, y - 2, x - 1, y - 14, 1.2, '#f0b840'); l.el(x - 1, y - 16, 4, 4, '#f0b840'); l.el(x - 1, y - 16, 1.5, 1.5, '#5a3820'); l.cap(x, y - 4, x - 4, y - 4, 1, '#f0b840')
    elif tipo == 'camara':
        l.tra(x, y - 4, y + 4, 6, 6, '#4a4660'); l.el(x - 1, y, 3, 3, '#8ad8f0'); l.tra(x + 3, y - 6, y - 5, 1.5, 1.5, '#d84a4a')
    elif tipo == 'caramelo':
        l.cap(x, y + 3, x - 2, y - 9, .8, '#f0e6d8'); l.el(x - 2, y - 13, 5.4, 5.4, '#ff6a9a'); l.el(x - 2, y - 13, 2.6, 2.6, '#fff0f4')
    elif tipo == 'dado':
        l.tra(x - 1, y - 5, y + 3, 4.5, 4.5, '#f4ecdc'); l.px([(x - 4, y - 3), (x - 1, y - 1), (x + 1, y + 1)], '#3a2030')
    elif tipo == 'vasija':
        l.el(x - 1, y - 1, 6, 6.5, '#c8683c'); l.tra(x - 1, y - 9, y - 7, 3.6, 3.6, '#e08850')
    elif tipo == 'carta':
        l.tra(x - 1, y - 4, y + 3, 6, 6, '#f8f0dc'); l.el(x - 1, y - 1, 1.6, 1.6, '#d84a4a')
    elif tipo == 'baston':
        l.cap(x, y - 16, x, y + 14, 1.1, '#8a5a38'); l.el(x, y - 17, 3, 3, '#a87048')
    elif tipo == 'libro':
        l.tra(x, y - 5, y + 4, 5, 5, '#5a6ac8'); l.tra(x, y - 1, y, 3, 3, '#ffe08a', borde=False)
    elif tipo == 'silbato':
        l.el(x - 1, y - 1, 3.2, 2.6, '#f0c040'); l.tra(x - 5, y - 2, y, 2, 2, '#f0c040')
    elif tipo == 'estrella':
        l.cap(x, y + 4, x - 1, y - 9, .9, '#7a5a9a'); l.el(x - 1, y - 13, 3, 5, '#ffe070'); l.el(x - 1, y - 13, 5, 3, '#ffe070', borde=False)
    elif tipo == 'bola':
        l.el(x - 1, y - 2, 5, 5, '#e85a4a'); l.el(x - 1, y - 2, 5, 5, '#f8f4ec', corte=lambda a, b: b > y - 1, borde=False)
    elif tipo == 'huevo':
        l.el(x - 1, y - 2, 5, 6.5, '#fff0d0'); l.px([(x - 3, y - 4), (x + 1, y - 1), (x - 2, y + 1)], '#ff9a6a')
    elif tipo == 'lazo':
        l.el(x - 1, y - 2, 6, 6, '#c8a068'); l.el(x - 1, y - 2, 3, 3, '#6a4a34')


def dibuja(v, dy=0, ojos=True, pose=None):
    l = Lienzo(0)
    piel, ropa, ropa2, pant = v['piel'], v['ropa'], v['ropa2'], v['pant']
    a, alto = v.get('ancho', 11), v.get('alto', 0)
    hx, hy = 31, 23 - alto
    # piernas, que no se mueven al respirar
    for s in (-1, 1):
        l.tra(31 + s * 5.2, 50, 58, 4, 4, pant); l.el(31 + s * 5.6 - 1, 59.2, 5.6, 3, v.get('bota', '#5a3a2c'))
    l.dy = dy
    if v.get('gorro') == 'capucha':
        gorro(l, 'capucha', v['cg'], hx, hy)
    if v.get('capa'):
        l.tra(32, 34 - alto, 54, a, a + 6, v['capa'])
    pelo(l, v['pelo'], v['cp'], hx, hy, True)
    # brazo de atrás, cuerpo y delantal
    if pose != 'viva':
        l.cap(41 + (a - 11), 37 - alto, 44 + (a - 11), 46, 3.9, ropa); l.el(44 + (a - 11), 48.5, 3, 2.9, piel)
    else:
        l.cap(41 + (a - 11), 37 - alto, 47 + (a - 11), 28 - alto, 3.8, ropa); l.el(47 + (a - 11), 25 - alto, 3.1, 3, piel)
    if v.get('falda'):
        l.tra(31, 34 - alto, 56, a * .72, a + 4, ropa)
    else:
        l.tra(31, 33 - alto, 52, a * .82, a, ropa)
    e = v.get('extra')
    if e == 'delantal':
        l.tra(29.5, 39 - alto, 53, 5.5, 7.5, ropa2)
    elif e == 'chaleco':
        l.tra(29, 34 - alto, 51, 3.2, 4, ropa2); l.px([(29, y) for y in (39, 43, 47)], '#ffe08a')
    elif e == 'rayas':
        for y in (38, 42, 46):
            l.tra(31, y, y + 1.4, a * .86, a * .9, ropa2, borde=False)
    elif e == 'cinto':
        l.tra(31, 46, 48.6, a * .97, a * .98, ropa2); l.el(29, 47.2, 1.8, 1.8, '#ffd84a')
    if v.get('bufanda'):
        l.tra(31, 33 - alto, 37 - alto, 9, 9, v['bufanda']); l.tra(37, 36 - alto, 44 - alto, 2.6, 3, v['bufanda'])
    # cabeza
    l.el(hx, hy, 11.4, 11, piel)
    l.el(hx + 11, hy + 2, 2.4, 3, piel)
    osc = '#2a1428'
    if ojos:
        for x in (hx - 7, hx + 2):
            l.px([(x, hy + 1), (x, hy + 2), (x, hy + 3), (x + 1, hy + 1), (x + 1, hy + 2), (x + 1, hy + 3)], osc); l.px([(x, hy + 1)], '#ffffff')
    else:
        for x in (hx - 8, hx + 1):
            L = [(x, hy + 2), (x + 1, hy + 1), (x + 2, hy + 1), (x + 3, hy + 2)] if pose == 'viva' else [(x + k, hy + 2) for k in range(4)]
            l.px(L, osc)
    l.px([(hx - 9, hy + 5), (hx - 8, hy + 5), (hx + 5, hy + 5), (hx + 6, hy + 5)], '#f0897a')
    l.el(hx - 3, hy + 4, v.get('nariz', 1.7), v.get('nariz', 1.7) * .85, v.get('cn', piel), borde=v.get('nariz', 0) > 2.4)
    if pose:
        l.px([(hx - 5, hy + 7), (hx - 4, hy + 8), (hx - 3, hy + 8), (hx - 2, hy + 8), (hx - 1, hy + 7), (hx - 4, hy + 7), (hx - 3, hy + 7), (hx - 2, hy + 7)], '#8a2c3c')
    elif not v.get('barba'):
        l.px([(hx - 5, hy + 7), (hx - 4, hy + 8), (hx - 3, hy + 8), (hx - 2, hy + 7)], '#8a4038')
    b = v.get('barba')
    if b == 'larga':
        l.el(hx - 2, hy + 12, 8.5, 8, v['cp'], corte=lambda x, y: y > hy + 6); l.el(hx - 7, hy + 6.5, 4.6, 2.3, v['cp']); l.el(hx + 2, hy + 6.5, 4.6, 2.3, v['cp'])
    elif b == 'bigote':
        l.el(hx - 7, hy + 6.6, 4.4, 2, v['cp']); l.el(hx + 1.5, hy + 6.6, 4.4, 2, v['cp'])
    elif b == 'corta':
        l.el(hx, hy + 4, 11.4, 8.4, v['cp'], corte=lambda x, y: y > hy + 5.4 + np.abs(x - hx + 2) * -.28 + 1.6)
    if v['pelo'] != 'nada' and v.get('gorro') != 'capucha':
        pelo(l, v['pelo'], v['cp'], hx, hy, False)
    if v.get('gafas'):
        for x in (hx - 6.5, hx + 2.5):
            m = np.abs(np.hypot(X - x - .0, Y - hy - 2 - dy) - 3.6) < .62
            l.a[m] = [70, 48, 80, 255]
    if v.get('gorro') and v['gorro'] != 'capucha':
        gorro(l, v['gorro'], v['cg'], hx, hy)
    # brazo de delante, con lo que lleva
    k = a - 11
    if pose == 'saluda' or pose == 'saluda2':
        q = 0 if pose == 'saluda' else 3
        l.cap(21 - k, 38 - alto, 14 - k, 28 - alto + q / 2, 3.9, ropa); l.el(12.5 - k + q, 24 - alto, 3.2, 3.2, piel)
    elif pose == 'viva':
        l.cap(21 - k, 37 - alto, 15 - k, 28 - alto, 3.9, ropa); l.el(14.5 - k, 25 - alto, 3.1, 3, piel)
    else:
        cosa(l, v.get('cosa'), 17 - k, 46)
        l.cap(21 - k, 38 - alto, 17.5 - k, 45, 3.9, ropa); l.el(17 - k, 47.5, 3.1, 3, piel)
    return l.a


P1, P2, P3, P4 = '#f6cfa8', '#d99a6c', '#a86a48', '#744632'
GENTE = {
    'pescador': dict(piel=P2, ropa='#3f7f9a', ropa2='#e8d8a8', pant='#54483c', pelo='calvo', cp='#e8e4ee', barba='larga', gorro='paja', cg='#e0b860', extra='chaleco', cosa='cana', nariz=2.8, ancho=12),
    'topera': dict(piel=P1, ropa='#8a5a3c', ropa2='#e0a040', pant='#4a5a7a', pelo='trenzas', cp='#b0482c', gorro='casco', cg='#f0b030', extra='cinto', cosa='pala'),
    'pajarera': dict(piel=P3, ropa='#5aa8d8', ropa2='#f4ecdc', pant='#6a4a5a', pelo='afro', cp='#3c2838', extra='rayas', cosa='silbato', bufanda='#ffcf4a'),
    'cuidadora': dict(piel=P1, ropa='#f090a8', ropa2='#fff4e4', pant='#a06a7a', pelo='mono', cp='#c8c0d0', extra='delantal', falda=1, gafas=1, cosa='huevo', ancho=12),
    'mercader': dict(piel=P2, ropa='#7a4aa0', ropa2='#ffd060', pant='#3c3458', pelo='nada', cp='#4a2c28', barba='bigote', gorro='panuelo', cg='#e8b040', extra='cinto', cosa='saco', ancho=14, nariz=2.6),
    'cerrajera': dict(piel=P4, ropa='#5c6478', ropa2='#a87048', pant='#3a3a4c', pelo='punta', cp='#e8e0f0', extra='delantal', cosa='llave'),
    'cocinero': dict(piel=P1, ropa='#f4f0ea', ropa2='#d8483c', pant='#4c4458', pelo='nada', cp='#8a5030', barba='bigote', gorro='cocinero', cg='#fbf8f2', extra='chaleco', cosa='cazo', ancho=15, nariz=2.8, cn='#f0a088'),
    'guardabosques': dict(piel=P3, ropa='#4e8a4a', ropa2='#8a5a34', pant='#5a4a34', pelo='largo', cp='#2e2430', gorro='pico', cg='#3f7040', extra='cinto', cosa='baston', alto=2),
    'bolero': dict(piel=P1, ropa='#e07038', ropa2='#fff0d8', pant='#3c5068', pelo='punta', cp='#5a3428', extra='delantal', gafas=1, cosa='bola', alto=1),
    'retratista': dict(piel=P2, ropa='#3c4a78', ropa2='#d8e4ff', pant='#2c2c44', pelo='largo', cp='#d8743c', gorro='boina', cg='#c8405c', extra='chaleco', cosa='camara'),
    'confitero': dict(piel=P4, ropa='#ffa8c8', ropa2='#ffffff', pant='#c05a8a', pelo='punta', cp='#6ad0d8', extra='rayas', cosa='caramelo', ancho=13),
    'tahur': dict(piel=P1, ropa='#2e6a50', ropa2='#ffd45a', pant='#2c2438', pelo='cola', cp='#2c2438', barba='corta', extra='chaleco', cosa='dado', capa='#6a2c4c'),
    'caminante': dict(piel=P2, ropa='#c89048', ropa2='#6a4a34', pant='#58684a', pelo='cola', cp='#6a3c28', gorro='gorra', cg='#d8503c', extra='cinto', cosa='baston', bufanda='#4aa0a0'),
    'alfarera': dict(piel=P3, ropa='#c85a48', ropa2='#e8cfa0', pant='#6a4038', pelo='mono', cp='#3a2428', extra='delantal', cosa='vasija', falda=1),
    'maestro': dict(piel=P2, ropa='#f0ece4', ropa2='#2c2c3c', pant='#dcd4c8', pelo='mono', cp='#d8d4e0', barba='larga', extra='cinto', bota='#c8a078'),
    'mensajera': dict(piel=P1, ropa='#4a78d8', ropa2='#ffe08a', pant='#33406a', pelo='trenzas', cp='#f0b848', gorro='gorra', cg='#3c5cb0', extra='cinto', cosa='carta', ancho=10),
    'astrologa': dict(piel=P3, ropa='#4a3a90', ropa2='#ffe08a', pant='#30265c', pelo='largo', cp='#b8a0f0', gorro='pico', cg='#5a48b0', extra='cinto', cosa='estrella', falda=1, capa='#33286c'),
    'nino': dict(piel=P1, ropa='#e8c040', ropa2='#c84a3c', pant='#4a6aa0', pelo='nada', cp='#7a4a2c', gorro='lana', cg='#c84a3c', extra='rayas', cosa='lazo', ancho=9, alto=-3, bufanda='#58b070'),
    'capitana': dict(piel=P4, ropa='#a83c3c', ropa2='#ffd45a', pant='#2e3048', pelo='cola', cp='#f0ece8', extra='cinto', cosa='baston', capa='#38446c', alto=2, ancho=12),
}

if __name__ == '__main__':
    fuera = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'entrenadores/sprites'
    for k, v in GENTE.items():
        for n, F in (('', [(0, True, None), (0, True, None), (1, False, None), (1, True, None)]), ('_accion', [(0, True, 'saluda'), (0, True, 'saluda2'), (0, False, 'viva'), (1, False, 'viva')])):
            h = np.concatenate([dibuja(v, *f) for f in F], 1)
            Image.fromarray(h, 'RGBA').save(fuera / f'vecino_{k}{n}.png')
    print(f'{len(GENTE)} vecinos')

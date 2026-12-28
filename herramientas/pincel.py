# El pincel de herramientas/vecinos.py: pinta con curvas a ocho veces el tamaño y lo pasa a pixel art de 64x64 con paleta cerrada y contorno.
# Las medidas van en píxeles del dibujo final. La luz viene de arriba a la izquierda.
import numpy as np
from PIL import Image, ImageDraw

N, S = 64, 8
G = N * S
TINTA = (24, 14, 32)


def rgb(c):
    return tuple(int(c[i:i + 2], 16) for i in (1, 3, 5)) if isinstance(c, str) else tuple(c)


def mezcla(a, b, t):
    a, b = rgb(a), rgb(b)
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def rampa(c):  # de la línea al brillo: 0 línea, 1 hondo, 2 sombra, 3 base, 4 luz, 5 brillo
    c = rgb(c)
    os = lambda k, t: mezcla(tuple(x * k for x in c), (62, 34, 104), t)
    return [os(.26, .22), os(.5, .2), os(.76, .13), c, mezcla(c, (255, 244, 214), .3), mezcla(c, (255, 252, 240), .62)]


def curva(P, cerrada, n=9):  # Catmull-Rom. Un punto repetido hace esquina
    P = [np.array(p, float) for p in P]
    m, out = len(P), []
    for i in range(m if cerrada else m - 1):
        q = [P[(i + k) % m] if cerrada else P[min(m - 1, max(0, i + k))] for k in (-1, 0, 1, 2)]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * q[1] + (q[2] - q[0]) * t + (2 * q[0] - 5 * q[1] + 4 * q[2] - q[3]) * t * t + (3 * q[1] - q[0] - 3 * q[2] + q[3]) * t ** 3))
    return out if cerrada else out + [P[-1]]


def corre(m, dx, dy):
    dx, dy = round(dx * S), round(dy * S)
    r = np.zeros_like(m)
    r[max(0, dy):G + min(0, dy), max(0, dx):G + min(0, dx)] = m[max(0, -dy):G - max(0, dy), max(0, -dx):G - max(0, dx)]
    return r


class Pincel:
    def __init__(self):
        self.a = np.zeros((G, G, 3), np.uint8)
        self.o = np.zeros((G, G), bool)
        self.dx = self.dy = 0
        self.pal = {TINTA}

    def t(self, P):
        return [((x + self.dx) * S, (y + self.dy) * S) for x, y in P]

    def tinta(self, m, c):
        c = rgb(c)
        self.pal.add(c)
        self.a[m] = c

    def viste(self, m, filo, c, sh, hi, lin, en):  # sombra abajo a la derecha, luz arriba a la izquierda y línea solo sobre lo ya pintado
        R = rampa(c)
        if en is not None:
            m = m & en
        if lin:
            f = filo & ~m & self.o
            self.tinta(f if en is None else f & en, R[0])
        self.o |= m
        self.tinta(m, R[3])
        if hi:
            self.tinta(m & ~corre(m, hi * .7, hi), R[4])
        if sh:
            self.tinta(m & ~corre(m, -sh * .8, -sh * .7), R[2])
            self.tinta(m & ~corre(m, -sh * .34, -sh * .3), R[1])
        return m

    def forma(self, P, c, sh=2.4, hi=1.1, lin=.8, en=None, recta=False):
        Q = self.t(P if recta else curva(P, True))
        Q = [tuple(q) for q in Q]
        i, j = Image.new('1', (G, G)), None
        ImageDraw.Draw(i).polygon(Q, fill=1)
        m = np.array(i)
        if lin:
            j = Image.new('1', (G, G))
            ImageDraw.Draw(j).line(Q + Q[:2], fill=1, width=round(lin * 2 * S), joint='curve')
            j = np.array(j)
        return self.viste(m, j, c, sh, hi, lin, en)

    def ova(self, x, y, rx, ry, c, **k):
        return self.forma([(x + rx * np.cos(a), y + ry * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 28, endpoint=False)], c, recta=True, **k)

    def tubo(self, P, c, sh=1.5, hi=.8, lin=.8, en=None):  # manga, mechón, palo: puntos con su radio
        Q = curva(P, False, 8 + int(3 * max(np.hypot(a[0] - b[0], a[1] - b[1]) / max(.7, min(a[2], b[2])) for a, b in zip(P, P[1:]))))
        i, j = Image.new('1', (G, G)), Image.new('1', (G, G))
        d, e = ImageDraw.Draw(i), ImageDraw.Draw(j)
        for x, y, r in Q:
            (x, y), r = self.t([(x, y)])[0], max(.05, r)
            for k, q in ((d, r * S), (e, (r + lin) * S)):
                k.ellipse((x - q, y - q, x + q, y + q), fill=1)
        return self.viste(np.array(i), np.array(j), c, sh, hi, lin, en)

    def raya(self, P, c, w=1, en=None, tono=3, recta=False):  # trazo plano: pliegue, ribete, hebra. Solo encima de lo pintado
        Q = [tuple(q) for q in self.t(P if recta else curva(P, False))]
        i = Image.new('1', (G, G))
        ImageDraw.Draw(i).line(Q, fill=1, width=max(1, round(w * S)), joint='curve')
        m = np.array(i) & (self.o if en is None else en)
        self.tinta(m, rampa(c)[tono])

    def px(self, x, y, c, w=1, h=1, tono=3, suelto=False):  # píxeles exactos del dibujo final
        x, y = round(x + self.dx) * S, round(y + self.dy) * S
        m = np.zeros((G, G), bool)
        m[max(0, y):max(0, y + h * S), max(0, x):max(0, x + w * S)] = True
        if suelto:
            self.o |= m
        self.tinta(m & self.o, rampa(c)[tono])

    def hoja(self):
        n = S * S
        A = self.a.reshape(N, S, N, S, 3).swapaxes(1, 2).reshape(N, N, n, 3).astype(int)
        O = self.o.reshape(N, S, N, S).swapaxes(1, 2).reshape(N, N, n)
        pal, out = np.array(sorted(self.pal)), np.zeros((N, N, 4), np.uint8)
        for y, x in zip(*np.nonzero(O.sum(2) >= n * .5)):
            q = A[y, x][O[y, x]]
            u, k = np.unique(q, axis=0, return_counts=True)
            c = u[k.argmax()]
            if k.max() < len(q) * .56:
                c = pal[((pal - q.mean(0)) ** 2).sum(1).argmin()]
            out[y, x] = [*c, 255]
        o = out[..., 3] > 0
        b = np.zeros_like(o)
        b[1:] |= o[:-1]; b[:-1] |= o[1:]; b[:, 1:] |= o[:, :-1]; b[:, :-1] |= o[:, 1:]
        out[b & ~o] = [*TINTA, 255]
        return out

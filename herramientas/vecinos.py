# Dibuja a los vecinos de las misiones secundarias (roguelike/misiones.json, «gente»), a los que cambian criaturas (roguelike/trueques.json, «gente»), al profesor y a la enfermera: entrenadores/sprites/<id>.png y <id>_accion.png.
# Uso: python3 herramientas/vecinos.py [carpeta de salida] [id...]    Necesita Pillow y numpy. Cómo pinta, en herramientas/pincel.py.
# Cada hoja son cuatro fotogramas de 64x64: respirar en la normal, con lo que cuelga moviéndose; en la de acción, dos hablando con la mano y dos de alegría.
# Cada persona es una función: p, el pincel; e, el fotograma. Mira a la izquierda. «A» es su lado izquierdo en pantalla, donde lleva las cosas; «B», el derecho, con el que saluda.
from multiprocessing import Pool
from pathlib import Path
from types import SimpleNamespace
import sys
import numpy as np
from PIL import Image
from pincel import Pincel, mezcla

CLARA, TRIGO, CANELA, CAFE = '#f8d2b0', '#e2a679', '#b0714c', '#7c4a36'
ORO, HIERRO, CUERO, MADERA, HUESO = '#e0a83c', '#9aa2ba', '#8a5638', '#9c6a40', '#efe4d0'
BOCA = '#8c2f40'


# ---------- piezas comunes ----------
def bota(p, x, c, alta=0, y=61.4, suela=None):
    if alta:
        p.tubo([(x + .6, y - 4 - alta, 3), (x + .4, y - 3, 2.9)], c)
    p.forma([(x - 5, y), (x - 5.2, y - 2.4), (x - 3, y - 4), (x - 1.8, y - 5.4), (x + 3, y - 5.4), (x + 3.4, y), (x + 3.4, y)], c, sh=1.6)
    if suela:
        p.raya([(x - 5, y - .5), (x + 3.3, y - .5)], suela, 1, recta=True)


def piernas(p, c, cb, a=25, b=37.5, r=3.4, alta=0, cadera=47, suela=None):
    for x, d in ((b, 1.5), (a, -1.5)):
        p.tubo([(31 + d * 2, cadera, r + .6), (x + .8, 53, r), (x + .4, 57, r - .4)], c)
        bota(p, x, cb, alta, suela=suela)


def brazo(p, hombro, codo, mano, manga, piel, r=3, puno=None, guante=None):
    (a, b), (c, d), (x, y) = hombro, codo, mano
    p.tubo([(a, b, r), (c, d, r), (x + (c - x) * .22, y + (d - y) * .22, r * .86)], manga)
    p.ova(x, y, 2.7, 2.6, guante or piel, sh=1.2, hi=.7)
    if puno:
        q = np.array([x - c, y - d], float)
        q /= max(.1, np.hypot(*q))
        n, k = np.array([-q[1], q[0]]) * r * .95, np.array([x, y]) - q * 2.6
        p.raya([k - n, k + n], puno, 1.5, recta=True)


def brazo_b(p, e, manga, piel, x=38.5, y=35, r=3, reposo=((43, 40), (43, 46)), **k):  # el que saluda y se alza
    codo, mano = {'': reposo, 'saluda': ((x + 6.5, y + 1), (x + 9.5, y - 6)), 'saluda2': ((x + 7, y + .5), (x + 12, y - 5)), 'viva': ((x + 7, y - 3), (x + 9, y - 11))}[e.b]
    brazo(p, (x, y), codo, mano, manga, piel, r, **k)
    if e.b:  # dedos abiertos
        for dx, dy in ((-1.8, -2.6), (.2, -3.4), (2.2, -2.6)):
            p.tubo([(mano[0], mano[1], 1), (mano[0] + dx, mano[1] + dy, .9)], k.get('guante') or piel, sh=0, hi=0, lin=.5)


def cabeza(p, piel, x=29, y=22, oreja=True, ancha=0):
    a = ancha
    p.forma([(x - 9 - a, y - 5), (x - 9.2 - a, y + 1), (x - 8.8 - a, y + 5), (x - 6 - a / 2, y + 8.6), (x - 2, y + 9.8 + a / 3), (x + 3 + a / 2, y + 8.4), (x + 7 + a, y + 4), (x + 8.5 + a, y - 2), (x + 6, y - 9), (x - 5, y - 9)], piel, sh=2, hi=0)
    if oreja:
        p.ova(x + 7.6 + a, y + 2.4, 2, 2.7, piel, sh=1)
        p.px(x + 7 + a, y + 2, piel, 1, 2, tono=2)


def cara(p, e, piel, iris='#5a3a2c', ceja='#3a2430', x=29, y=22, boca=True, rubor='#f08a78', serio=False, vieja=False, pestana=False, nariz=True):
    L = '#241428'
    if e.ojos == 'viva':
        for a in (x - 8, x + 1):
            p.px(a, y + 2, L, 1, 1); p.px(a + 1, y + 1, L, 2, 1); p.px(a + 3 - (a < x), y + 2, L)
    elif e.ojos == 'cierra' or vieja:
        p.px(x - 8, y + 2, L, 2); p.px(x - 6, y + 3, L) if vieja else None; p.px(x + 1, y + 2, L, 3)
    else:
        for a, w in ((x - 8, 2), (x + 1, 3)):
            p.px(a, y, L, w); p.px(a, y + 1, L, 2, 2); p.px(a, y + 3, iris, 2); p.px(a, y + 2, iris, 1, 1); p.px(a + (w == 3), y + 1, '#ffffff')
            if w == 3:
                p.px(a + 2, y + 1, '#fbf4f0', 1, 3); p.px(a + 3, y, L, 1, 1)
        if pestana:
            p.px(x + 4, y - 1, L); p.px(x - 9, y, L)
    d = 1 if serio else 0
    p.px(x - 8, y - 3 + (not d), ceja, 2); p.px(x - 7 + d, y - 3 + d, ceja, 1); p.px(x + 1, y - 3 + d, ceja, 2); p.px(x + 3, y - 3 + (not d) * 0, ceja, 1)
    if nariz:
        p.px(x - 5, y + 3, piel, 1, 2, tono=2); p.px(x - 6, y + 3, piel, 1, 1, tono=4)
    if rubor:
        r = mezcla(piel, rubor, .55)
        p.px(x + 3, y + 5, r, 2); p.px(x - 9, y + 5, r, 1)
    if boca:
        if e.boca == 'abierta':
            p.px(x - 5, y + 6, BOCA, 3, 2); p.px(x - 5, y + 6, '#ffffff', 3); p.px(x - 4, y + 8, BOCA)
        else:
            p.px(x - 5, y + 7, BOCA, 2); p.px(x - 3, y + 6, BOCA)


def torso(p, c, hombros=8.5, cintura=7.5, cadera=8.5, y0=31.5, y1=48, x=31, **k):
    return p.forma([(x - hombros, y0 + 3), (x - hombros + 2.5, y0), (x + hombros - 2, y0), (x + hombros, y0 + 3), (x + cintura, (y0 + y1) / 2 + 1), (x + cadera, y1), (x + cadera, y1), (x, y1 + 1), (x - cadera, y1), (x - cadera, y1), (x - cintura, (y0 + y1) / 2 + 1)], c, **k)


def hebras(p, L, c, tono=2, w=.8, en=None):
    for q in L:
        p.raya(q, c, w, en, tono)


# ---------- la gente ----------
def pajarera(p, e):  # capa de plumas, pelo enorme y un pájaro que vive en él
    P, AZ, PE = CANELA, '#3f9ad0', '#56344a'
    w = e.w
    for k, (x, y) in enumerate([(50, 53), (46, 56), (41, 57), (36, 57)]):  # cola de la capa
        p.tubo([(40, 36, 4), (44 + k * -.8, 45, 4), (x + w, y, 1)], ['#2f6fb0', AZ, '#58b8e0', AZ][k])
    piernas(p, '#e8c890', '#b0603c', alta=1)
    p.dy += e.dy
    for x, y, r in ((17, 25, 5.5), (43, 27, 6), (38, 30, 5), (14.5, 17, 5.5), (46, 19, 6), (43, 11, 6), (19, 9, 6)):
        p.ova(x, y, r, r, PE, sh=2.4, hi=1.2, lin=.5)
    t = torso(p, '#f0dcb4', cadera=9.5, y1=49)
    p.forma([(22, 43), (40, 43), (42, 52), (36, 50), (31, 53), (26, 50), (20, 52)], '#d8683c', recta=True)
    p.raya([(22, 44), (40, 44)], ORO, 1.6)
    p.tubo([(26, 34, .6), (29, 39, .6), (32, 34, .6)], ORO, sh=0)
    p.ova(29, 40, 1.6, 2, '#f8d860')
    if not e.b:
        brazo_b(p, e, '#f0dcb4', P, puno=ORO)
    # capa por filas de plumas
    for fila, (yy, c) in enumerate([(41, '#2f6fb0'), (37.5, AZ), (34, '#6cc8ea')]):
        for x in ([20, 24, 37, 41] if fila < 2 else [21, 25, 29, 33, 37, 40]):
            p.tubo([(x + (31 - x) * .15, yy - 4, 2.6), (x, yy, 2.4), (x - (31 - x) * .08, yy + 3.4, .5)], c, sh=1.1)
    brazo(p, (23, 36), (17, 39), (13, 34 - e.a), '#6cc8ea', P, 2.6, puno=ORO)
    cabeza(p, P)
    for x, y, r in [(18, 18, 4.4), (36, 9, 6.6), (27, 8, 6.6), (21, 13, 5.4), (29, 13, 5.6), (37, 14, 5.4), (40.6, 21, 4.4)]:
        p.ova(x, y, r, r * .9, PE, sh=2.2, hi=1.2, lin=.4)
    for x, y in ((16, 7), (24, 5), (34, 6), (43, 9), (20, 12), (28, 11), (36, 12), (46, 17), (14, 15), (42, 25)):  # rizos
        p.raya([(x - 1.4, y + 1.2), (x, y), (x + 1.6, y + .8)], PE, .9, tono=5); p.raya([(x, y + 3), (x + 1.8, y + 2.2)], PE, .9, tono=1)
    p.tubo([(17.6, 17.4, 1.1), (27, 15, 1.3), (38.6, 17.4, 1.1)], '#f0b840', sh=.8)
    cara(p, e, P, '#2a7a5a', PE, pestana=True)
    for x, c in ((41, '#ff7a4a'), (43, '#ffd050')):
        p.tubo([(37, 18, .8), (x, 24, 1.5), (x + 1, 28, .4)], c, sh=.8)
    # el pájaro
    y = 7 + (e.w > 0)
    p.tubo([(37, y + 1, 1.8), (42, y - 1, 1)], '#d87828'); p.ova(33, y, 5.2, 4.4, '#f4c840', sh=1.6); p.tubo([(34.6, y + .6, 1.9), (38, y + 1.4, .8)], '#d87828', sh=.8)
    p.forma([(28.6, y - 1.4), (24.6, y + .4), (28.8, y + 1.6)], '#e85a30', recta=True, sh=0); p.px(30, y - 2, '#241428', 1, 2); p.px(32, 1 + (e.w > 0), '#d87828', 2, 2, suelto=True)
    # silbato de madera
    p.tubo([(10, 32 - e.a, 1.3), (14, 32 - e.a, 1.8)], ORO)
    if e.b:  # por delante del pelo
        brazo_b(p, e, '#f0dcb4', P, puno=ORO)


def mercader(p, e):  # un puesto entero a la espalda
    P, MO, AM = TRIGO, '#7a48a8', '#f0b440'
    p.dy += e.dy
    M = '#a86c3c'
    p.forma([(30, 12), (52, 10), (56, 14), (57, 44), (53, 50), (34, 50)], M, sh=4)
    p.tubo([(31, 10, 3.6), (43, 8, 4), (57, 9.5, 3.6)], '#d85a4c'); hebras(p, [[(38, 5), (38.6, 12)], [(46, 4), (47, 12)], [(53, 5.5), (54, 13)]], '#f8e8c8', 3, 1.6)
    p.forma([(43, 25), (55, 24), (56, 36), (44, 37)], '#8a5230', sh=1.8, recta=True); p.raya([(43, 28), (56, 27)], '#6c3c24', 1.4); p.px(49, 27, ORO, 2, 3)
    p.raya([(42, 14), (42, 48)], '#5c3424', 1.4); p.raya([(52, 14), (53, 48)], '#5c3424', 1.2)
    p.dy -= e.dy
    piernas(p, '#4a3a68', '#c8503c', r=4, a=24, b=39)
    p.dy += e.dy
    p.tubo([(56, 38, .5), (57 + e.w * .6, 42, .5)], '#5c3424', sh=0); p.forma([(54 + e.w, 42), (60 + e.w, 42), (61 + e.w, 49), (53 + e.w, 49)], '#5cc0b0', sh=1.6); p.px(56 + e.w, 44, '#fff4c0', 2, 3)
    t = torso(p, MO, 11, 12, 13, y1=53)
    p.forma([(25, 31), (34, 31), (33, 44), (35, 55), (25, 55), (26, 42)], '#f4e2c0', en=t, sh=1.4)
    hebras(p, [[(20, 46), (19, 52)], [(39, 46), (41, 52)], [(37, 38), (38, 43)]], MO, 1)
    p.raya([(18, 52), (45, 52)], AM, 1.5, en=t)
    p.tubo([(19.5, 45, 1.9), (31, 46.5, 2.1), (43, 45, 1.9)], '#d8483c'); p.tubo([(24, 47, 1.6), (22, 52, 2), (23 + e.w * .6, 56, 1)], '#d8483c'); p.ova(25, 46.5, 2, 2, AM)
    p.tubo([(37, 31, 1.2), (36, 38, 1.2), (39, 43, 1.2)], CUERO, sh=.8)
    brazo_b(p, e, MO, P, x=41, puno=AM, r=3.6, reposo=((46, 40), (40, 43)))
    cabeza(p, P, ancha=1)
    cara(p, e, P, '#4a6a3c', '#4a2c28', boca=False, nariz=False)
    if e.boca:
        p.px(25, 31, BOCA, 4, 1)
    p.tubo([(26, 27.5, 1.6), (21, 28.5, 1.8), (17, 26, .5)], '#5a3026'); p.tubo([(26, 27.5, 1.6), (32, 29, 1.9), (36.5, 26, .5)], '#5a3026')
    p.ova(24, 25.3, 2.6, 2.2, mezcla(P, '#e8705c', .4), sh=1.1)
    p.ova(37.6, 28, 1.5, 1.7, AM, sh=.8)
    # turbante
    p.ova(29.5, 12.5, 12, 7.6, AM, sh=3); p.tubo([(17.5, 17, 2.2), (27, 14, 2.9), (39, 18, 2.4)], AM); p.tubo([(19, 11, 1.8), (30, 9.5, 2.4), (41, 15, 2)], AM); p.tubo([(24, 6.8, 1.2), (31, 6.4, 1.6), (38, 10, 1.4)], AM)
    p.ova(24.5, 13.5, 2.3, 2.7, '#e0405c', sh=1); p.tubo([(25, 11, 1), (27, 5, 1.6), (31 + e.w, 2.6, .5)], '#58c0a8')
    # la bolsa del dinero
    y = 43 - e.a
    p.ova(12, y + 5, 5.4, 5.6, '#d8a868', sh=2.2); p.tubo([(9.5, y - 1.6, 1.1), (12, y - .4, 1.4), (15, y - 1.8, 1.1)], '#b07c44'); p.px(11, y + 4, AM, 2, 3); p.px(10, y + 5, AM, 4, 1)
    brazo(p, (22, 36), (15.5, 38), (13.5, y - .5), MO, P, 3.6, puno=AM)


def cuidadora(p, e):  # abuela redonda, chal de punto y un huevo bien abrigado
    P, RO, LA = CLARA, '#d8688c', '#d4cce0'
    piernas(p, '#f0e4dc', '#8a4a58', a=26, b=36.5)
    p.forma([(21, 40), (41, 40), (46, 50), (47.5, 57), (40, 58.5), (31, 59), (22, 58.5), (14.5, 57), (16, 50)], RO, sh=4)
    hebras(p, [[(20, 48), (18.5, 57)], [(38, 47), (40.5, 57)], [(43, 50), (45, 56)]], RO, 1)
    f = p.forma([(24, 42), (35, 42), (37, 50), (37, 57), (22.5, 57), (22.5, 50)], '#fbf0e0', sh=1.8)
    p.raya([(23, 55), (37, 55)], '#f0a0b0', 1); p.px(25, 50, RO); p.px(34, 51, RO); p.px(30, 53, RO)
    p.dy += e.dy
    p.ova(33, 7.8, 6, 5, LA, sh=2.2); p.tubo([(24, 3.5, .6), (42, 9, .6)], '#e0a040', sh=0); p.ova(24, 3.5, 1.3, 1.3, '#e85a5a', sh=0); hebras(p, [[(29, 7), (33, 5), (37, 7)]], LA, 5)
    t = torso(p, RO, 10.5, 11, 11.5, y1=46)
    brazo_b(p, e, '#e8dcd0', P, x=41, r=3.4, puno='#f0a0b0', reposo=((45.5, 40), (36, 44.5)) if not e.b else ((0, 0), (0, 0)))
    CH = '#6a9a8c'
    p.forma([(19, 38), (20, 32), (26, 30.5), (37, 30.5), (43, 33), (45, 39), (43, 42), (37, 38), (30, 42), (22, 41)], CH, sh=2.4)
    for x, y in ((21, 37), (24, 34), (27, 37), (30, 39), (34, 36), (38, 34), (40, 38), (42, 36), (24, 39), (36, 33)):
        p.px(x, y, '#c8e4c8')
    for x, y in ((19, 41), (22, 43), (43, 42), (40, 42), (45, 40)):
        p.px(x, y, CH, 1, 1, tono=4, suelto=True)
    cabeza(p, P, ancha=.6)
    p.forma([(18, 23), (18, 14), (24, 9.5), (33, 9.5), (40, 15), (41, 25), (37.5, 21), (35, 15.5), (29, 15), (24, 17), (20, 20)], LA, sh=2.4)
    hebras(p, [[(20, 17), (24, 13), (28, 11.5)], [(24, 15.5), (29, 13), (34, 14)]], LA, 1); hebras(p, [[(22, 13), (26, 11)], [(33, 12), (37, 16)]], LA, 5)
    cara(p, e, P, '#5a6a9a', '#b0a4c0', vieja=False)
    for x in (20, 29):  # gafas de media luna
        p.px(x, 21, ORO, 1, 4); p.px(x + (4 if x == 20 else 5), 21, ORO, 1, 4); p.px(x + 1, 25, ORO, 3 if x == 20 else 4)
    p.px(25, 22, ORO, 4); p.px(35, 22, ORO, 2)
    p.ova(38, 28, 1.2, 1.4, '#f4f0ff', sh=.6)
    # el huevo
    y = 44 - e.a
    brazo(p, (21, 37), (13.5, 41), (15, y + 5), '#e8dcd0', P, 3.4, puno='#f0a0b0')
    p.ova(20.5, y - 1, 6.4, 8, '#fff0d4', sh=2.6)
    for q in ((17, y - 5), (22, y - 6), (19, y - 1), (24, y - 2)):
        p.px(q[0], q[1], '#f0925c', 2, 1); p.px(q[0], q[1] + 1, '#f0925c', 1, 1)
    b = p.forma([(12.5, y), (17, y + 1.5), (21, y), (25, y + 1.6), (28.5, y), (27.5, y + 7), (21, y + 9.5), (14, y + 7)], '#e85a5a', sh=2.2); hebras(p, [[(12, y + 4), (20, y + 5.6), (29, y + 4)]], '#fbf0e0', 3, 1.2, b); mano(p, 16, y + 6, P)


def profesor(p, e):  # Quejigo: la boina es la cúpula de una bellota
    P, BL, VE, BE = CLARA, '#eef0f8', '#4c8c44', '#8a5a34'
    piernas(p, '#6a5444', '#a8703c', a=25.5, b=37)
    p.forma([(36, 38), (43, 42), (47 + e.w, 57), (40, 58), (22, 58), (15, 56), (19, 42)], BL, sh=3.6)
    p.dy += e.dy
    t = torso(p, VE, 9.5, 9, 9.5, y1=50)
    p.forma([(26, 30), (32, 30), (30, 37)], '#f8f4e8', recta=True, sh=0); p.forma([(26, 33.5), (29, 35), (26.4, 37)], '#d8543c', recta=True, sh=.6); p.forma([(33, 33.5), (29.4, 35), (32.6, 37)], '#d8543c', recta=True, sh=.6)
    p.raya([(29, 37), (29, 50)], VE, .9, tono=1)
    for y in (39, 42, 45, 48):
        p.px(27, y, ORO)
    p.tubo([(30, 44, .5), (33, 46, .5), (36, 43, .5)], ORO, sh=0, hi=0)
    # bata abierta
    p.forma([(20, 33), (25, 31), (23.5, 40), (24, 57), (15, 56), (17.5, 44)], BL, sh=2.4)
    p.forma([(34, 31), (41, 33), (44, 44), (47 + e.w * .6, 57), (36, 58), (35.5, 42)], BL, sh=3)
    p.forma([(24.5, 31), (22, 36), (24.6, 40), (25.5, 36)], BL, recta=True, sh=1); p.forma([(34, 31), (37.5, 36), (35, 41), (33.5, 36)], BL, recta=True, sh=1)
    p.forma([(37, 47), (42.5, 46.5), (43.2, 51), (37.6, 51.6)], BL, recta=True, sh=1); p.px(39, 45, '#e0a040', 1, 2); p.px(41, 45, '#4c8cd8', 1, 2)
    brazo_b(p, e, BL, P, x=40, r=3.2, reposo=((45, 40), (43.5, 45.5)))
    p.forma([(17.5, 23), (17, 15), (41, 15), (43.5, 22), (41, 29), (37, 27)], BL, sh=2)
    cabeza(p, P, ancha=.4)
    p.forma([(35, 15), (41, 17), (44, 23), (40.5, 25), (41.5, 28.5), (36.6, 28), (36, 22)], BL, sh=1.6)
    p.forma([(18.4, 16), (21, 16), (20, 21.5), (17, 21)], BL, sh=.8)
    cara(p, e, P, '#4a7a3c', BL, boca=False, nariz=False)
    if e.boca:
        p.px(24, 31, BOCA, 4, 2)
    for x, w in ((19, 6), (28, 7)):  # gafas redondas
        p.px(x + w - 2, 21, '#d8f4ff', 1, 2)
        p.px(x + 1, 20, '#5a4a6a', w - 2); p.px(x + 1, 26, '#5a4a6a', w - 2); p.px(x, 21, '#5a4a6a', 1, 5); p.px(x + w - 1, 21, '#5a4a6a', 1, 5)
    p.px(25, 22, '#5a4a6a', 3); p.px(35, 22, '#5a4a6a', 2)
    p.tubo([(25.5, 29, 2), (20.5, 30.4, 2.2), (16.8, 28.4, .5)], BL); p.tubo([(26, 29, 2), (32, 30.6, 2.3), (37, 28, .5)], BL)
    p.ova(25, 26.4, 2.6, 2.3, mezcla(P, '#e8705c', .45), sh=1.1)
    # boina de bellota, con sus escamas
    b = p.forma([(15, 16.5), (15.5, 11), (21, 5.6), (30, 3.8), (39, 6.4), (44, 12), (44.5, 17), (37, 17.8), (29, 16.6), (21, 17.8)], BE, sh=3.4, hi=1.4)
    for f in range(4):
        for x in range(14 + f % 2 * 2, 46, 4):
            p.px(x, 6 + f * 3, BE, 2, 1, tono=1) if b[(6 + f * 3 + p.dy) * 8 + 4, x * 8 + 4] else None
            p.px(x + 1, 7 + f * 3, BE, 1, 1, tono=4) if b[(7 + f * 3 + p.dy) * 8 + 4, x * 8 + 12] else None
    p.raya([(15, 16), (21, 16.8), (29, 15.6), (37, 16.8), (44.5, 16)], BE, 1.2, tono=1)
    p.tubo([(30, 4.5, 1.4), (31, 2.6, 1.1)], '#6a4a2c'); p.tubo([(31, 3.5, .8), (36, 3.2, 1.8), (40 + e.w * .5, 4, .4)], '#7ab84c', sh=1)
    # el cuaderno
    y = 42 - e.a
    p.tubo([(22, 36, 3.2), (17, 41, 3.1), (18, 45, 2.8)], BL)
    p.forma([(9, y - 5), (20, y - 7), (22, y + 5), (11, y + 7.4)], '#b8443c', recta=True, sh=1.8); p.forma([(10.6, y + 5.6), (21.6, y + 3.6), (22, y + 5), (11, y + 7.2)], '#f4e8cc', recta=True, sh=0)
    p.ova(15.2, y - 1, 2.6, 2.8, ORO, sh=1); p.px(15, y - 2, '#7ab84c', 1, 3)
    mano(p, 19, y + 4.6, P)


def enfermera(p, e):  # cofia de lino, capa verde, delantal con una hoja y el maletín siempre a punto
    P, V, LI, PE = CANELA, '#2f8f86', '#f4f0e6', '#3a2a4a'
    piernas(p, '#e8e4f0', '#5a4668', a=26, b=36.5)
    p.forma([(38, 33), (45, 37), (48.5 + e.w, 50), (46, 53), (39, 50)], V, sh=2.6)
    p.dy += e.dy
    p.forma([(22.5, 40), (39.5, 40), (43, 49), (44, 55.5), (36, 57), (27, 57), (18.6, 55.5), (20, 48)], '#8cc8c0', sh=3)
    f = p.forma([(24, 41), (36, 41), (38, 49), (38, 55), (23, 55), (23, 49)], LI, sh=1.8)
    p.raya([(23.6, 53.4), (37.4, 53.4)], V, 1)
    brazo_b(p, e, '#8cc8c0', P, x=39.6, r=3, puno=LI)
    torso(p, '#8cc8c0', 9, 8, 8.6, y1=44)
    p.forma([(24.5, 34), (35.5, 34), (36, 43), (24, 43)], LI, sh=1.4)
    p.forma([(26.6, 40.6), (27.6, 37), (32.6, 35.6), (31.8, 40), (28.6, 41.4)], '#4aa858', sh=1); p.raya([(27, 41), (31, 37)], '#d8f0b0', .8)
    p.forma([(20.6, 37), (21.6, 31.6), (28, 30.4), (37, 30.4), (42, 33), (42.4, 37.6), (37, 34.6), (30, 35.4), (25, 34.6)], V, sh=1.8); p.ova(29, 33.4, 1.6, 1.6, ORO, sh=.7)
    p.forma([(21, 14), (30, 9), (39, 13), (42.6, 21), (42, 29.6), (37, 31), (36, 23), (24, 20)], PE, sh=2.2)
    cabeza(p, P)
    p.forma([(19, 23), (18.6, 15), (24, 11), (34, 11), (39.6, 16), (40.4, 27), (37, 24), (35.4, 17.6), (28, 16.6), (22.6, 19)], PE, sh=2); hebras(p, [[(21, 18), (25, 14.4), (30, 13.6)], [(37, 17), (38.6, 22)]], PE, 5)
    cara(p, e, P, '#2f7a6a', '#2a1c38', pestana=True)
    p.forma([(18.4, 15.4), (19, 8.6), (25, 4), (34, 4), (40.4, 9), (41.4, 16.6), (34, 12.6), (26, 12.4)], LI, sh=2.6); p.raya([(19, 14.6), (26, 11.8), (34, 12), (41, 15.8)], V, 1.3)
    p.forma([(40, 13), (45 + e.w, 17), (46.6 + e.w, 25), (42.6, 22)], LI, sh=1.4)
    y = 47 - e.a  # el maletín
    brazo(p, (22.6, 36.6), (16.6, 40.6), (14.6, y - 2), '#8cc8c0', P, 3, puno=LI)
    p.tubo([(11, y + 1, .8), (12, y - 2, .8), (17.4, y - 2, .8), (18.4, y + 1, .8)], '#5a3420', sh=.3)
    p.forma([(6.6, y + 1), (22.4, y + 1), (23, y + 10.6), (6, y + 10.6)], CUERO, recta=True, sh=2.2); p.raya([(6.4, y + 4), (22.6, y + 4)], '#5a3420', 1)
    p.ova(14.6, y + 6.6, 2.8, 2.6, LI, sh=.8); p.px(14, y + 5, '#4aa858', 2, 3); p.px(13, y + 6, '#4aa858', 4, 1)


def mano(p, x, y, piel, r=2.7):
    p.ova(x, y, r, r * .95, piel, sh=1.2, hi=.7)


def pescador(p, e):  # anzuelos en el sombrero, red al hombro y el cubo con la cena
    P, PE, BA = TRIGO, '#3c86a0', '#eeeaf2'
    # red a la espalda
    p.dy += e.dy
    r = p.forma([(38, 32), (48, 31), (55, 38), (56, 49), (49, 55), (40, 51)], '#7c8a5c', sh=3)
    for k in range(-6, 8):
        p.raya([(34 + k * 4, 30), (54 + k * 4, 56)], '#7c8a5c', .9, r, 0, True); p.raya([(54 + k * 4, 30), (34 + k * 4, 56)], '#7c8a5c', .9, r, 5, True)
    p.tubo([(38, 33, 1), (47, 31, 1.1), (55, 38, 1), (56, 48, .9)], MADERA)
    p.dy -= e.dy
    piernas(p, '#6a7a3c', '#4c5a34', r=3.9, alta=2, a=25, b=38.5, suela='#e0a03c')
    p.dy += e.dy
    t = torso(p, '#f0e2c4', 10.5, 11.5, 11.5, y1=50)
    for y in (35, 38, 41):
        p.raya([(19, y), (44, y)], '#d85a48', 1.1, t)
    f = p.forma([(20, 41), (24, 39), (38, 39), (43, 41), (43.5, 51), (31, 53), (19, 51)], '#7c8c44', sh=3.4)
    p.tubo([(24, 32, 1.4), (24.5, 41, 1.5)], '#7c8c44', sh=.9); p.tubo([(38, 32, 1.4), (38, 41, 1.5)], '#7c8c44', sh=.9); p.px(24, 40, ORO, 2, 2); p.px(37, 40, ORO, 2, 2)
    p.forma([(27, 44), (36, 44), (36, 50), (31.5, 51), (27, 50)], '#93a452', sh=1.2, recta=True); p.px(34, 42, '#e8503c', 2, 2); p.px(34, 41, '#ffffff', 2)
    brazo_b(p, e, PE, P, x=41, r=3.4, puno='#f0e2c4', reposo=((46.5, 40), (45, 46)))
    p.forma([(19, 24), (19, 16), (40, 16), (42, 24), (39, 29)], BA, sh=2)
    cabeza(p, P, ancha=.6)
    cara(p, e, P, '#3c7090', BA, boca=False, nariz=False, vieja=e.ojos != 'viva')
    p.forma([(18.5, 26), (24, 28), (30, 26.8), (37, 22), (39, 28), (37, 37), (30, 43.5), (25, 42), (20, 35)], BA, sh=2.8, hi=1.4)
    hebras(p, [[(22, 32), (24, 38)], [(28, 33), (28.6, 41)], [(33, 30), (32.4, 38)]], BA, 2); p.tubo([(24, 28, 1.7), (19.5, 29.6, 1.7), (16.6, 28, .4)], BA, sh=.9); p.tubo([(25, 28, 1.7), (30, 29.8, 1.8), (34.4, 27.6, .4)], BA, sh=.9)
    if e.boca:
        p.px(23, 31, BOCA, 4, 2)
    p.ova(24, 25.6, 2.7, 2.3, mezcla(P, '#e8705c', .45), sh=1.1)
    p.tubo([(20, 19.4, .9), (24, 20, 1.1)], BA, sh=0); p.tubo([(29, 20, 1.1), (34, 19.2, .9)], BA, sh=0)
    SO = '#e2b45c'
    s = p.forma([(9.5, 18.5), (16, 14.5), (30, 12.4), (44, 14), (51, 18), (43, 20), (30, 18.4), (17, 20.4)], SO, sh=2)
    hebras(p, [[(13, 18), (22, 16), (30, 15)], [(33, 15), (42, 16.6), (48, 18)], [(18, 16), (26, 14.4)]], SO, 2)
    c = p.forma([(20, 15), (21.5, 8), (28, 5), (36, 6.4), (40, 14.6), (30, 13.6)], SO, sh=2.4); hebras(p, [[(24, 13), (25, 8)], [(29, 12), (30, 6)], [(34, 12), (34, 7)]], SO, 2)
    p.tubo([(20.4, 14, 1.3), (30, 12.3, 1.4), (40, 14, 1.3)], '#b8483c', sh=.8)
    p.px(24, 10, '#e8f0ff', 1, 3); p.px(25, 13, '#e8f0ff'); p.px(26, 11, '#e8503c', 2, 2); p.px(35, 9, '#58c0e0', 1, 3); p.px(36, 8, '#ffe07a', 1, 2)
    # el cubo
    y = 46 - e.a
    p.tubo([(12, y + 3, 2), (10 - e.w, y - 3, 1.6)], '#5aa8c8', sh=1); p.forma([(10 - e.w, y - 2), (5.6 - e.w, y - 6), (10 - e.w, y - 5), (13 - e.w, y - 7.4)], '#78c4dc', sh=1, recta=True)
    p.forma([(6, y + 2), (18.5, y + 2), (17, y + 12), (7.6, y + 12)], '#8e98b4', sh=2.4, recta=True); p.raya([(6, y + 3), (18.4, y + 3)], '#8e98b4', 1.4, tono=4); p.raya([(6.8, y + 8), (17.8, y + 8)], '#8e98b4', 1, tono=1)
    p.raya([(18, y + 2), (17, y - 2), (14, y - 3)], '#4c5470', 1)
    brazo(p, (21, 36), (16, 39), (15.5, y - 2), PE, P, 3.4, puno='#f0e2c4')


def topera(p, e):  # capucha de topo, manoplas con garras y tierra hasta en las cejas
    P, TO, PE, MO = CLARA, '#6e5268', '#c8542c', '#4a6a94'
    piernas(p, MO, '#8a5a34', r=3.6, alta=1, a=24.5, b=38.5)
    p.dy += e.dy
    for k, y in enumerate((29, 33.4, 37.6, 41.4)):
        p.ova(43 + k * .7 + e.w * k * .2, y, 2.9 - k * .2, 2.7, PE, sh=1.3)
        p.tubo([(45.6, 43.6, 1.4), (46.6 + e.w, 47.5, .4)], PE); p.raya([(44, 43.5), (47.6, 43.5)], '#ffd050', 1.4)
    t = torso(p, '#f2d49a', 9, 9.5, 10, y1=49)
    p.forma([(21, 41), (25, 38), (36, 38), (41, 41), (41.5, 51), (31, 52), (20.5, 51)], MO, sh=3)
    p.tubo([(25, 32, 1.4), (26, 40, 1.4)], MO, sh=.8); p.tubo([(37, 32, 1.4), (36, 40, 1.4)], MO, sh=.8); p.px(25, 39, ORO, 2, 2); p.px(35, 39, ORO, 2, 2)
    p.forma([(27.5, 42), (34, 42), (34, 47), (30.7, 48), (27.5, 47)], MO, sh=1, recta=True); p.px(36, 47, '#e8a85c', 3, 3); p.raya([(35.6, 46.6), (39.4, 46.6)], '#f6e6c4', .8)
    p.px(23, 48, '#e85a4a', 2, 3)
    p.tubo([(22, 48, 1.5), (31, 49.4, 1.5), (41, 48, 1.5)], CUERO, sh=.8); p.px(30, 48, ORO, 3, 3)
    GA = '#8a4e3c'
    def garra(x, y, ar):
        p.ova(x, y, 4.2, 3.8, GA, sh=1.8)
        for dx in (-3, 0, 3):
            p.tubo([(x + dx, y + (-2 if ar else 2), 1.2), (x + dx * 1.25, y + (-7.4 if ar else 7.4), .5)], HUESO, sh=.6, hi=0)
    if e.b:
        q = {'saluda': (47, 26), 'saluda2': (50, 28), 'viva': (47, 23)}[e.b]
        p.tubo([(39, 35, 3), (45, 36, 3), (q[0], q[1] + 4, 2.6)], '#f2d49a'); garra(*q, True)
    else:
        p.tubo([(39, 35, 3), (44, 40, 2.9), (44, 43, 2.7)], '#f2d49a'); garra(44, 46, False)
    # capucha
    p.ova(18.5, 12.5, 3.2, 3.2, TO, sh=1.2); p.ova(40.5, 11, 3.8, 3.8, TO, sh=1.4); p.ova(40, 11.5, 2, 2, '#e89aa0', sh=0)
    p.forma([(17, 28), (16.4, 17), (22, 8.6), (31, 6.8), (40, 10.6), (43.5, 20), (42, 30), (36, 34), (24, 33)], TO, sh=3.6, hi=1.6)
    cabeza(p, P, oreja=False)
    p.forma([(19, 24), (18, 17), (23, 13), (32, 12.6), (38.6, 17), (39.4, 25), (36.4, 22), (34, 18), (31, 20.4), (28, 17.6), (25, 20.6), (23, 18.6), (21, 22)], PE, sh=1.8)
    hebras(p, [[(24, 18), (26, 14.4)], [(31, 18.6), (31.4, 14)], [(36, 19), (35.4, 15.4)]], PE, 1); hebras(p, [[(22, 17), (24, 15)], [(28, 15.4), (30, 14)]], PE, 5)
    cara(p, e, P, '#5a7a3c', PE)
    for q in ((33, 28), (35, 29), (20, 28)):
        p.px(*q, '#9a6a48', 2)
    p.px(31, 26, '#d8805c'); p.px(33, 25, '#d8805c')
    p.forma([(16.6, 17.6), (18, 10), (25, 6), (34, 6.4), (41, 11), (43.4, 18), (37, 14.6), (28, 12.8), (21, 14)], TO, sh=2.6, hi=1.6)
    p.ova(20.6, 11.8, 2.6, 2.3, '#f08a9a', sh=1); p.px(25, 9, '#241428', 2, 2); p.px(25, 9, '#ffffff')
    p.tubo([(29, 9.6, 1), (36, 11, 1), (43, 17, 1)], CUERO, sh=.6)
    p.ova(33.5, 9.8, 3.8, 3.6, '#7a7e94', sh=1.2); p.ova(33, 9.6, 2.4, 2.2, '#fff0a0', sh=0)
    # pala
    y = 40 - e.a
    p.tubo([(13, y - 12, 1.1), (13, y + 9, 1.1)], MADERA); p.tubo([(10.4, y - 12.6, 1), (15.6, y - 12.6, 1)], MADERA)
    p.forma([(8.6, y + 8), (17.6, y + 8), (17.6, y + 14), (13, y + 19.4), (8.6, y + 14)], HIERRO, sh=1.8); p.raya([(13, y + 9), (13, y + 14)], HIERRO, 1, tono=1)
    p.tubo([(22, 35, 3), (17, 39.5, 3), (14.6, y + 1.4, 2.7)], '#f2d49a')
    p.ova(15, y + .8, 4, 3.9, GA, sh=1.8)
    for dy in (-2, .8, 3.6):
        p.tubo([(13.6, y + dy, 1.1), (8.4, y + dy + .8, .5)], HUESO, sh=.6, hi=0)


def cerrajera(p, e):  # la llave más grande que ha hecho, y un ojo que ve por dentro de las cerraduras
    P, PE, CH = CAFE, '#f0ecf6', '#46506e'
    y = 0 - e.a
    piernas(p, '#343850', '#8a4a3a', alta=2, a=24, b=38.5)
    p.dy += e.dy
    t = torso(p, CH, 9, 8, 9, y1=49)
    p.forma([(26, 31), (34, 31), (31, 40)], '#e06848', recta=True, sh=1)
    p.forma([(22.5, 42), (27, 38), (34, 38), (39, 42), (40.5, 55), (31, 56.5), (21.5, 55)], '#a86c44', sh=3); p.tubo([(26, 32, .9), (27.4, 39, .9)], '#a86c44', sh=.6); p.tubo([(36, 32, .9), (34, 39, .9)], '#a86c44', sh=.6)
    p.forma([(26, 44), (35.5, 44), (35.5, 50), (26, 50)], '#8a5438', recta=True, sh=1); p.px(28, 41, HIERRO, 1, 5); p.px(30, 42, '#e06848', 1, 4); p.px(33, 41, ORO, 1, 5)
    p.tubo([(22, 47, 1.1), (18, 48, 1.1)], CUERO)
    # manojo de llaves en la cadera
    p.ova(41.5, 48, 2.6, 2.6, ORO, sh=.8); p.ova(41.5, 48, 1.2, 1.2, CH, sh=0, hi=0, lin=0)
    for dx, c in ((-2.4, HIERRO), (0, ORO), (2.4, '#d8804c')):
        p.tubo([(41.5 + dx * .4, 50, .7), (41.5 + dx + e.w * .5, 55, .7)], c, sh=0, lin=.6); p.px(42 + dx + e.w * .5, 54, c, 2, 1, suelto=True)
    brazo_b(p, e, CH, P, x=39, guante='#a86c44', puno='#e06848', reposo=((45, 39.5), (41.5, 44)))
    p.forma([(33, 14), (39, 13), (41.6, 20), (40, 27), (36, 28)], '#8a84a4', sh=1.4)
    cabeza(p, P)
    p.px(36, 28, ORO); p.px(37, 26, ORO)
    cara(p, e, P, '#e0a040', PE, pestana=True, serio=True)
    # cresta
    p.forma([(18.6, 21), (17, 14), (12.6, 11.4), (18, 9.6), (17, 4), (23, 6), (25.4, 1.6), (30, 5), (35, 1.8), (37, 7), (43, 7), (40.4, 12), (44, 17), (38.6, 18.6), (36, 15), (30, 15.4), (26, 18.6), (23.4, 16), (21, 18)], PE, sh=2.6, hi=1.3)
    hebras(p, [[(20, 14), (20, 8)], [(25, 13), (26, 5)], [(30, 12.6), (32, 6)], [(35, 13), (39, 9)]], PE, 2); hebras(p, [[(22, 13), (22.6, 9)], [(28, 11), (29, 7)]], PE, 5); hebras(p, [[(23, 16), (27, 13.4), (33, 13)]], '#b0a0d8', 3)
    if e.ojos != 'viva':  # lupa de relojero
        p.ova(31.6, 23.6, 3.8, 3.7, ORO, sh=1); p.ova(31.6, 23.6, 2.5, 2.4, '#8ae0e8', sh=0, hi=1); p.px(30, 22, '#ffffff', 1, 2); p.raya([(35, 22), (39, 19)], '#5a3a34', 1)
    # la llave
    K = '#e8a838'
    p.tubo([(12, 44 + y, 1.6), (12, 21 + y, 1.6)], K); p.ova(12, 15 + y, 5.8, 5.8, K, sh=2)
    m = p.ova(12, 15 + y, 3, 3, '#4a3050', sh=0, hi=0); p.ova(12, 15 + y, 1.6, 1.6, '#e0506c', sh=.8, hi=.6)
    p.px(11, 8 + y, K, 2, 2, suelto=True)
    p.forma([(5, 41 + y), (11, 41 + y), (11, 49 + y), (8.8, 49 + y), (8.8, 46.6 + y), (7.2, 46.6 + y), (7.2, 49 + y), (5, 49 + y)], K, recta=True, sh=1.2); p.tubo([(12, 42 + y, 1.6), (12, 50 + y, 1.6)], K)
    p.raya([(10.4, 24 + y), (13.8, 24 + y)], K, 1.4, tono=1)
    brazo(p, (23, 36), (18, 39.5), (13, 35 + y), CH, P, puno='#e06848', guante='#a86c44')


def cocinero(p, e):  # ancho como su olla
    P, BL, RO = CLARA, '#f6f2ec', '#d8483c'
    piernas(p, '#58688c', '#5a3a34', r=4.4, a=24, b=39)
    p.dy += e.dy
    # olla a la espalda
    p.ova(45, 41, 11, 12.5, '#5a6078', sh=4, hi=1.6); p.tubo([(51, 28, 1.3), (56, 32, 1.4), (57, 37, 1.2)], '#3c4056'); p.ova(47, 41, 6, 7, '#6c738e', sh=0, hi=0, lin=0)
    t = torso(p, BL, 12.5, 14, 13.5, y1=52, sh=4)
    p.forma([(17.4, 44), (24, 42), (38, 42), (44.6, 44), (45, 55), (31, 58), (17, 55)], RO, sh=3.6)
    hebras(p, [[(24, 45), (23, 55)], [(38, 45), (40, 55)]], RO, 1); p.raya([(17, 54), (31, 56.6), (45, 54)], '#f8c860', 1.2)
    for y in (36, 40):
        p.px(25, y, '#5a4a6a', 2, 2); p.px(32, y, '#5a4a6a', 2, 2)
    p.forma([(28, 46), (35, 46), (35, 50), (31.5, 52), (28, 50)], '#f8c860', sh=1); p.px(31, 48, RO, 2, 1)
    p.tubo([(18.6, 44, 1.2), (31, 43, 1.4), (44, 44, 1.2)], '#8a2c34', sh=.6)
    brazo_b(p, e, BL, P, x=42, r=4, puno=RO, reposo=((49, 40), (42, 46)))
    cabeza(p, P, ancha=2)
    p.forma([(22, 32), (35, 30.6), (38, 33), (32, 36.4), (27, 35.4)], '#4ca05a', sh=1.4); p.forma([(27, 34), (24, 39), (28, 38), (30, 40), (31, 34.6)], '#4ca05a', sh=1.2, recta=True)
    p.forma([(35, 14), (40, 15), (40, 24), (37, 23)], '#8a4a2c', sh=1)
    cara(p, e, P, '#5a3a2c', '#8a4a2c', boca=False, nariz=False)
    if e.boca:
        p.px(22, 30, BOCA, 6, 2)
    p.tubo([(25, 27.6, 1.8), (20, 28.6, 2.1), (16, 25, 1), (16.4, 23, .4)], '#8a4a2c'); p.tubo([(26, 27.6, 1.8), (32, 29, 2.2), (36.4, 25.4, 1), (36, 23.4, .4)], '#8a4a2c')
    p.ova(24.6, 25.2, 3, 2.6, mezcla(P, '#e8604c', .55), sh=1.2)
    # gorro
    for x, y, r in ((22, 9, 6), (37, 8.6, 6.4), (29.6, 6.6, 6.6)):
        p.ova(x, y, r, r * .86, BL, sh=2.2, hi=1)
    p.forma([(19, 11), (39.6, 10.6), (39, 18), (29, 16.6), (19.6, 18.2)], BL, sh=2, lin=.4); hebras(p, [[(24, 9), (24.4, 13)], [(29.6, 8), (29.6, 13)], [(35, 9), (34.6, 13)]], BL, 2); p.raya([(19.6, 17), (29, 15.6), (39, 17)], RO, 1.3)
    # cucharón, con lo que haya dentro
    y = 34 - e.a
    p.tubo([(12, y + 11, 1.1), (11, y - 6, 1), (10, y - 9, 1)], '#b8bed0'); p.forma([(4, y - 13), (15.6, y - 13), (14, y - 7.6), (10, y - 6), (5.8, y - 7.6)], '#b8bed0', sh=1.6); p.ova(9.8, y - 13, 5.6, 1.7, '#f09a3c', sh=0); p.px(8, y - 14, '#7ac050', 2)
    p.px(8 + round(e.w), y - 18, '#fff4e8', 1, 2, suelto=True); p.px(12 - round(e.w), y - 20, '#fff4e8', 1, 2, suelto=True)
    brazo(p, (20.6, 37), (14, 42), (12, y + 5), BL, P, 4, puno=RO)


def guardabosques(p, e):  # capa de hojas y un zorzal de guardia
    P, VE, PE, OS = CANELA, '#4c8a48', '#3a2636', '#7a5236'
    piernas(p, '#8a7048', '#5c3c2c', alta=3, a=24.5, b=38.5, suela='#3a2430')
    p.dy += e.dy
    # capa de hojas por detrás
    for k, (x, y, c) in enumerate([(49, 52, '#34683c'), (45, 55, VE), (40, 56, '#34683c'), (51, 46, VE)]):
        p.forma([(34, 34), (41, 34), (x + 2 + e.w * .6, y - 5), (x + e.w * .8, y), (x - 4, y - 3)], c, sh=1.8)
        p.raya([(39, 38), (x - 1 + e.w * .7, y - 2)], c, .8, tono=5)
    p.forma([(34, 16), (41, 20), (44 + e.w * .5, 32), (43 + e.w, 43), (38, 40), (34, 32)], PE, sh=2); hebras(p, [[(39, 24), (41, 32), (40.6, 39)]], PE, 5)
    t = torso(p, '#c8a468', 8.5, 7.6, 9, y1=49)
    p.forma([(22, 45), (40, 45), (42, 53), (36, 51), (31, 54), (26, 51), (20.4, 53)], '#c8a468', sh=2, recta=True)
    p.tubo([(22, 45, 1.5), (31, 46.2, 1.5), (40, 45, 1.5)], OS, sh=.8); p.px(30, 45, ORO, 3, 3); p.forma([(34, 46), (40, 46), (40, 51.6), (34, 51.6)], OS, recta=True, sh=1.2); p.px(36, 48, '#e8c878', 2)
    p.raya([(24, 32), (38, 45)], OS, 1.8)
    if not e.b:
        brazo_b(p, e, '#c8a468', P, x=39, puno=OS, guante=OS)
    for (x, y, c) in ((20.5, 37.5, '#68a850'), (26, 39, VE), (32, 38.6, '#68a850'), (38, 39, VE), (43, 37, '#68a850')):
        p.forma([(x + 2 - (x - 31) * .2, 30.5), (x + 4, 34), (x, y + 3), (x - 3.4, 34)], c, sh=1.6)
        p.raya([(x + (31 - x) * .15, 33), (x, y + 1)], c, .7, tono=5)
    p.forma([(17.6, 30), (17, 18), (40, 16), (43, 30), (38, 33), (36, 22), (22, 22), (21, 31)], PE, sh=1.8)
    cabeza(p, P)
    p.forma([(18.4, 24), (18, 15), (28, 12), (38, 14), (39.6, 24), (36, 20), (30, 17.6), (25, 20.4), (21, 19.4)], PE, sh=1.4); hebras(p, [[(21, 17), (25, 15.6)], [(32, 16), (36, 18)]], PE, 5)
    cara(p, e, P, '#4c9a4c', PE, serio=True, pestana=True)
    p.px(30, 28, '#e8e0c8', 2); p.px(31, 27, '#e8e0c8')  # pintura de guerra
    # sombrero de ala con pluma
    p.forma([(11, 18), (17, 14.6), (30, 12.6), (43, 13), (50, 9.6), (47, 17), (38, 18.6), (28, 17.6), (18, 20)], VE, sh=1.8)
    p.forma([(19.6, 15), (22, 7), (27, 7.6), (32, 4.6), (38, 7), (41, 14.6), (30, 13.6)], VE, sh=2.8); p.tubo([(19.8, 14, 1.2), (30, 12.6, 1.3), (41, 13.6, 1.2)], OS, sh=.6)
    p.tubo([(36, 12.6, .8), (42, 6, 1.8), (48 + e.w, 2.6, .4)], '#e8683c'); p.raya([(37, 12), (42, 6.4), (47, 3)], '#e8683c', .7, tono=5)
    # cayado con el pájaro
    y = -e.a
    p.tubo([(12, 60 + y, 1.1), (12.6, 40 + y, 1.2), (11.6, 22 + y, 1.4), (13, 15 + y, 1.5), (9.6, 12 + y, 1.4), (6.6, 15 + y, 1.1), (8, 18 + y, .8)], '#8c6444')
    p.tubo([(12, 28 + y, .7), (16, 24 + y, .6)], '#8c6444', sh=0); p.forma([(15, 25 + y), (17, 21 + y), (20, 22 + y), (18, 25 + y)], '#8ad05a', sh=.8)
    p.ova(11.6, 9 + y, 3.4, 3, '#58a0d0', sh=1.2); p.ova(10.6, 10 + y, 2, 1.8, '#f4c89a', sh=0, lin=0); p.px(7, 8 + y, '#f0b040', 1, 1, suelto=True); p.px(10, 7 + y, '#241428'); p.tubo([(14, 9 + y, 1.4), (17.6, 11 + y + e.w * .5, .5)], '#3c70a8')
    brazo(p, (23, 36), (18, 40), (12.8, 37 + y), '#c8a468', P, puno=OS, guante=OS)
    if e.b:  # por delante del pelo
        brazo_b(p, e, '#c8a468', P, x=39, puno=OS, guante=OS)


def bolero(p, e):  # aprendiz: gafas enormes, quemaduras en el mandil y tres esferas en el aire
    P, NA, PE = CLARA, '#e8763a', '#6a3a2a'
    piernas(p, '#4a6484', '#6a4434', a=25, b=37.5, r=3.1, alta=1)
    p.dy += e.dy
    t = torso(p, '#f4e6cc', 8.2, 7.2, 8, y1=48)
    for x in (22.6, 39.4):
        p.raya([(x, 33), (x, 48)], NA, 2.2, t)
    p.forma([(22.4, 42), (26, 36), (36, 36), (39.4, 42), (40, 54), (31, 56), (21.6, 54)], '#7a5648', sh=2.8); p.tubo([(26, 31.6, 1), (27, 37, 1)], '#7a5648', sh=.6); p.tubo([(36, 31.6, 1), (35, 37, 1)], '#7a5648', sh=.6)
    for q in ((25, 50), (34, 40), (37, 47)):
        p.px(*q, '#3a2430', 2); p.px(q[0], q[1] + 1, '#3a2430')
    p.forma([(26, 43), (35, 43), (35, 48.4), (26, 48.4)], '#926a54', recta=True, sh=1); p.px(28, 40, HIERRO, 1, 4); p.px(27, 40, HIERRO, 3); p.px(32, 41, '#e0b04c', 1, 3)
    brazo_b(p, e, '#f4e6cc', P, x=38.6, r=2.9, guante='#c07848', puno='#7a5648', reposo=((44.4, 40), (45, 45)))
    if not e.b:  # martillo de bolita
        p.tubo([(45, 41, 1), (46, 53, 1)], MADERA); p.tubo([(42, 53, 2.2), (50, 52.6, 2.2)], HIERRO); mano(p, 45, 45, '#c07848')
    cabeza(p, P)
    cara(p, e, P, '#3c8a8a', PE); p.px(31, 26, '#e09070'); p.px(33, 25, '#e09070'); p.px(19, 26, '#e09070'); p.px(32, 29, '#6a5a64', 3); p.px(33, 30, '#6a5a64')
    p.forma([(19, 23), (16.4, 19), (18, 14), (13.6, 11), (19, 9.6), (19.6, 4), (25, 6.6), (30, 2.6), (32, 6.6), (39, 4.4), (38.6, 9), (45, 11), (41, 14.6), (43.4, 20), (39, 25), (37, 19.6), (33, 17), (31, 20.4), (27.6, 16.6), (24.6, 20), (22.4, 17.6), (21, 20)], PE, sh=2.6, hi=1.2)
    hebras(p, [[(36, 14), (40, 11)], [(37, 17), (41, 18)], [(22, 9), (23, 7)]], PE, 5)
    p.tubo([(18, 14.6, 1), (28, 11.6, 1.1), (41, 14.4, 1)], '#4a3040', sh=0)
    for x, r in ((22, 3.6), (31, 4.3)):
        p.ova(x, 11.6, r, r, ORO, sh=1.3); p.ova(x, 11.6, r - 1.5, r - 1.5, '#7ae0e0', sh=1.2, hi=.8); p.px(x - 1.4, 10, '#ffffff', 1, 2)
    # malabares
    f = 0 if not e.w else 1
    L = [(6, 31, '#e8543c'), (13, 21 - f * 2, '#48a8e0'), (18.5, 29 + f, '#8ac850')] if not f else [(5.6, 27, '#e8543c'), (14, 18, '#48a8e0'), (17.6, 31, '#8ac850')]
    for x, y, c in L:
        y -= e.a + 2
        b = p.ova(x, y, 3.7, 3.7, c, sh=1.8, hi=1); p.raya([(x - 4, y + 1), (x + 4, y + 1)], ORO, 1.2, b); p.px(x - 1.4, y - 2.4, '#ffffff', 1, 1)
    brazo(p, (23, 36), (18, 41), (11, 38 - e.a), '#f4e6cc', P, 2.9, guante='#c07848', puno='#7a5648')


def retratista(p, e):  # abrigo largo, boina y una cámara de fuelle con trípode al hombro
    P, AB, PE, RO = TRIGO, '#34406c', '#e0702c', '#c83c58'
    p.dy += e.dy
    for a, b in (((37, 44), (52, 14)), ((39, 45), (56, 17)), ((36, 42), (48, 12))):
        p.tubo([(*a, 1), (*b, 1)], MADERA, sh=.6)
    p.dy -= e.dy
    piernas(p, '#d8d0e0', '#6a2c3c', a=26, b=36.6, r=2.9, alta=2)
    p.dy += e.dy
    p.forma([(23, 40), (40, 40), (45 + e.w * .8, 55), (38, 54), (35, 48), (28, 48), (25, 55), (18, 55)], AB, sh=3)
    t = torso(p, AB, 8.6, 7.4, 8.4, y1=48)
    p.forma([(26, 31), (34, 31), (32, 42), (29.4, 46), (27, 42)], '#f4ecdc', sh=1.2); p.px(29, 39, '#d8c8b8', 1, 1); p.px(29, 43, '#d8c8b8')
    p.forma([(25, 31), (22.6, 36), (28.4, 45), (27, 37)], '#4c5a90', recta=True, sh=.8); p.forma([(35, 31), (38, 36), (31, 45.4), (32.6, 37)], '#4c5a90', recta=True, sh=.8)
    p.px(35, 42, ORO); p.px(35, 45, ORO); p.raya([(19, 53.4), (25, 53.6)], '#7a88c0', 1); p.raya([(38, 53), (45, 53.6)], '#7a88c0', 1)
    brazo_b(p, e, AB, P, x=39, r=2.9, puno='#7a88c0', reposo=((45, 38), (40.6, 42.4)))
    p.tubo([(23, 32, 1.8), (30, 34.6, 2.3), (37, 32, 1.8)], '#f0b848'); p.tubo([(33, 34, 1.8), (36, 39, 1.9), (35 + e.w, 43.6, 1.2)], '#f0b848')
    p.forma([(17.4, 30), (17, 17), (40, 15), (43.6, 24), (42, 32), (37, 31), (35, 22), (22, 22), (21, 31)], PE, sh=2.2); hebras(p, [[(40, 21), (41, 29)]], PE, 5); hebras(p, [[(38, 23), (39, 30)]], PE, 1)
    cabeza(p, P, oreja=False)
    p.forma([(18, 27), (17.6, 15), (29, 11), (39, 15), (40.6, 28), (37, 28.6), (35.6, 20.6), (30, 20.4), (24, 19.6), (21, 20.4), (20.6, 25)], PE, sh=1.8); hebras(p, [[(24, 18.6), (25, 15)], [(30, 19.4), (30, 15)], [(35, 19), (34, 15)]], PE, 1); hebras(p, [[(21, 17), (23, 15)], [(27, 16.6), (28, 15)], [(37, 20), (38.4, 25)]], PE, 5)
    cara(p, e, P, '#4a6ac0', '#a8481c', pestana=True); p.px(24, 29, '#d83c50', 2)
    p.forma([(15, 14.6), (17, 8), (26, 4.4), (37, 5), (46, 9.6), (47.6, 15), (41, 16.4), (30, 14), (21, 16)], RO, sh=2.8, hi=1.5); p.raya([(17, 15.2), (29, 13.2), (41, 15.6)], RO, 1.2, tono=1); p.tubo([(31, 5, .9), (32, 2, .8)], RO); p.px(38, 10, ORO, 3, 2); p.px(39, 9, ORO)
    # cámara de fuelle
    y = 38 - e.a
    p.forma([(12, y - 6), (21, y - 6), (21, y + 6), (12, y + 6)], '#7a4630', recta=True, sh=2); p.raya([(12, y - 5.4), (21, y - 5.4)], ORO, 1); p.raya([(12, y + 5.4), (21, y + 5.4)], ORO, 1)
    p.forma([(12, y - 4), (7, y - 3), (7, y + 3.4), (12, y + 4.4)], '#3c3048', recta=True, sh=1); p.px(9, y - 3, '#8a7898', 1, 6); p.px(11, y - 4, '#8a7898', 1, 8)
    p.ova(6, y, 3, 3.6, ORO, sh=1); p.ova(5.4, y, 1.7, 2.2, '#6ac8e8', sh=0); p.px(5, y - 1, '#ffffff')
    p.px(16, y - 8, HIERRO, 4, 2, suelto=True); p.ova(18, y - 10, 2.8, 2.4, '#e8eef8', sh=1)
    if e.b == 'saluda2':
        for q in ((18, y - 16), (12, y - 14), (24, y - 14)):
            p.px(*q, '#ffe67a', 1, 2, suelto=True)
    p.tubo([(23, 36, 2.9), (20, 42, 2.8), (18, y + 5, 2.5)], AB); mano(p, 16, y + 4.4, P)


def confitero(p, e):  # pelo de algodón de azúcar
    P, RO, CI, BL = CAFE, '#f088b0', '#5cc8d0', '#fff6f0'
    piernas(p, '#f4e4d8', '#c8486c', r=3.4, a=24.6, b=38.4)
    for x in (24.6, 38.4):
        p.raya([(x - 4, 52.6), (x + 4, 51.6)], CI, 1.4)
    p.dy += e.dy
    p.forma([(38, 44), (44, 46), (49 + e.w, 56), (43, 54.6), (39, 57), (36, 50)], RO, sh=2)
    t = torso(p, RO, 10.5, 10, 10.6, y1=51)
    for x in (22, 26, 36, 40.4):
        p.raya([(x + (31 - x) * .1, 30), (x, 52)], BL, 1.7, t)
    p.forma([(27, 31), (34, 31), (33.6, 46), (30.6, 49), (27.6, 46)], BL, sh=1.4)
    for y, c in ((39, '#e8506c'), (43, CI)):
        p.ova(30.5, y, 1.5, 1.5, c, sh=.6)
    p.tubo([(20.8, 47, 1.3), (30, 48.6, 1.3), (41.4, 47, 1.3)], '#a83c68', sh=.6)
    brazo_b(p, e, RO, P, x=40.6, r=3.4, puno=BL, guante=BL, reposo=((46, 40), (44, 46)))
    # pajarita de caramelo
    p.forma([(29, 34), (22.6, 30.8), (22.6, 37.6)], '#ffd050', recta=True, sh=1.2); p.forma([(31, 34), (37.6, 30.8), (37.6, 37.6)], '#ffd050', recta=True, sh=1.2); p.ova(30, 34, 2, 2, '#e8506c', sh=.8)
    for x, y, r, c in ((40, 20, 5.4, '#4ab0c8'), (18.6, 18, 4, CI)):
        p.ova(x, y, r, r, c, sh=2)
    cabeza(p, P)
    cara(p, e, P, '#e8809c', '#c0f0f0', rubor='#ff7a90')
    for x, y, r, c in ((38, 13, 6.4, CI), (20.4, 12.6, 5, '#f8a8d0'), (28, 11, 7, CI), (34, 7, 5.6, '#f8a8d0'), (26.6, 4.6, 3.6, CI)):
        p.ova(x, y + (e.w * .4 if y < 8 else 0), r, r * .84, c, sh=2.2, hi=1.3)
    hebras(p, [[(24, 12), (27, 9), (31, 11), (29, 14)], [(36, 13), (39, 11), (41, 14)], [(32, 7), (34, 5.4), (37, 7)]], CI, 5, .9)
    for q, c in (((22, 9), '#ffd050'), ((32, 14), '#ffffff'), ((37, 9), '#ffffff'), ((29, 6), '#e8506c'), ((42, 18), '#ffd050')):
        p.px(*q, c, 2, 1)
    # piruleta gigante
    y = -e.a
    p.tubo([(11.6, 50 + y, 1), (11.6, 26 + y, 1)], BL, sh=.7)
    m = p.ova(11.4, 18.6 + y, 8, 8, '#e8486c', sh=0, hi=0)
    for k in range(6):
        g = k * np.pi / 3 + .3 * e.w
        p.raya([(11.4 + r * np.cos(g + r * .22), 18.6 + y + r * np.sin(g + r * .22)) for r in range(0, 11, 2)], [BL, '#ffd050'][k % 2], 1.7, m)
    p.raya([(6, 15 + y), (8.4, 12.4 + y), (11, 11.6 + y)], '#ffffff', 1.1, m); p.tubo([(8.6, 28 + y, 1), (11.6, 27.4 + y, 1.2), (14.8, 28.4 + y, 1)], CI, sh=.5)
    brazo(p, (21.6, 36), (17, 41), (12, 39 + y), RO, P, 3.4, puno=BL, guante=BL)


def tahur(p, e):  # chistera con un as, abrigo con vuelo y cara de no haber sido
    P, VE, PE, VI = CLARA, '#23624e', '#2c2238', '#7a2848'
    p.dy += e.dy
    p.forma([(36, 34), (43, 38), (50 + e.w, 52), (53 + e.w * 1.6, 58), (44, 56), (36, 57), (33, 44)], VI, sh=3); hebras(p, [[(41, 42), (46, 55)]], VI, 1)
    p.dy -= e.dy
    piernas(p, '#3a3450', '#241c30', a=24, b=38, r=2.9, alta=2, suela='#c8a04c')
    p.dy += e.dy
    p.forma([(24, 42), (38, 42), (43 + e.w * .6, 56), (36, 53), (31, 47), (26, 53), (19, 56)], VE, sh=2.6)
    t = torso(p, VE, 8.6, 7, 7.8, y1=47)
    p.forma([(26, 31), (35, 31), (34, 44), (30.6, 48), (27, 44)], '#f0c04c', sh=1.6); p.forma([(27.4, 31), (33.6, 31), (30.4, 37)], '#f8f4ec', recta=True, sh=.6)
    for q in ((29, 40), (32, 40), (29, 44), (32, 44)):
        p.px(*q, '#a8702c')
    p.ova(30.4, 33.6, 1.6, 1.8, '#e0405c', sh=.6)
    p.forma([(25, 30.6), (22, 36), (26.6, 43), (27, 35)], '#357f66', recta=True, sh=.8); p.forma([(35.6, 30.6), (39, 36), (34.6, 43), (34, 35)], '#357f66', recta=True, sh=.8)
    if not e.b:
        brazo_b(p, e, VE, P, x=38.6, r=2.9, puno='#f8f4ec', reposo=((45.4, 39), (40, 44.6)))
    p.tubo([(38, 22, 3), (43, 25, 3), (45, 31, 2.6), (43 + e.w, 38, .5)], PE); p.raya([(41, 24), (43.6, 30)], PE, .9, tono=5); p.px(39, 24, '#e0405c', 2, 3)
    p.forma([(33, 14), (40, 15), (40.4, 25), (36.6, 26)], PE, sh=1.2)
    cabeza(p, P)
    p.forma([(18.8, 24), (18.6, 16), (30, 14), (37.6, 16), (37, 21), (33, 18.6), (27, 21), (22, 19.6)], PE, sh=1.2); p.raya([(22, 18.4), (26, 17.6)], PE, .9, tono=5)
    cara(p, e, P, '#8a5ab0', PE, serio=True, boca=False)
    p.px(24, 29, BOCA, 3) if not e.boca else p.px(24, 28, BOCA, 3, 1); p.px(27, 28, BOCA)
    p.px(22, 27, PE, 3); p.px(25, 27, PE, 3); p.px(21, 28, PE); p.px(28, 28, PE); p.forma([(24.4, 30.4), (28, 30.4), (26, 34)], PE, recta=True, sh=0)
    p.px(36, 28, ORO, 1, 2)
    # chistera
    p.forma([(20, 14), (17.6, 3.6), (28, 2), (39.4, 2.6), (38.6, 13.6), (30, 13)], VE, sh=2.8, hi=1.5); p.raya([(19.4, 11.6), (29, 10.8), (39, 11.2)], '#e0405c', 2.4)
    p.forma([(13, 16), (16, 12.6), (30, 12), (43, 11.8), (47.6, 14.4), (41, 16.6), (29, 15.4), (18, 17.6)], VE, sh=1.4)
    p.forma([(33, 4.6), (38, 2), (42.4, 9.6), (37.4, 11.4)], '#fbf6ea', recta=True, sh=.6); p.px(37, 5, '#d8344c', 2, 2); p.px(38, 7, '#d8344c')
    # abanico de cartas
    y = 39 - e.a
    for g, c in ((-1.0, '#f4e8d8'), (-.45, '#fbf6ea'), (.1, '#f4e8d8'), (.65, '#fbf6ea')):
        s, k = np.sin(g), np.cos(g)
        q = lambda a, b: (13 + a * k + b * s, y + 1 + a * s - b * k)
        p.forma([q(-2.7, 3), q(2.7, 3), q(2.7, 12.6), q(-2.7, 12.6)], c, recta=True, sh=.8, hi=0); cx, cy = q(-.6, 9.6); p.px(cx - .5, cy - .5, '#d8344c' if g in (-1.0, .1) else '#2c2238', 2, 2)
    brazo(p, (23, 36), (18, 41.6), (13.4, y), VE, P, 2.9, puno='#f8f4ec')
    if e.b != 'viva':  # un dado que no toca el suelo
        yy = 50 + (e.w > 0) * -2
        p.forma([(8, yy), (13, yy), (13, yy + 5), (8, yy + 5)], '#fbf6ea', recta=True, sh=1); p.px(9, yy + 1, '#d8344c'); p.px(11, yy + 3, '#d8344c')
    if e.b:  # por delante del pelo
        brazo_b(p, e, VE, P, x=38.6, r=2.9, puno='#f8f4ec', reposo=((45.4, 39), (40, 44.6)))


def caminante(p, e):  # la casa a cuestas
    P, CH, PE, MO = TRIGO, '#d09a4c', '#6a3a28', '#5a7a4c'
    p.dy += e.dy
    p.forma([(37, 20), (51, 19), (56, 25), (56, 47), (51, 51), (37, 50)], MO, sh=3.4); p.forma([(40, 36), (54, 36), (54, 46), (41, 46)], '#6c9058', recta=True, sh=1.6); p.raya([(38, 28), (56, 28)], CUERO, 1.6); p.px(47, 27, ORO, 2, 3); p.px(47, 40, ORO, 2, 2)
    p.tubo([(38, 15.6, 3.7), (48, 14.6, 3.9), (57, 15.6, 3.6)], '#c85a6c'); p.ova(57.6, 15.6, 2.6, 3.4, '#f0c8b0', sh=0); p.ova(57.6, 15.6, 1.2, 1.7, '#c85a6c', sh=0, hi=0, lin=.4); p.raya([(43, 11), (43.4, 20)], CUERO, 1.3); p.raya([(52, 10), (52.4, 20)], CUERO, 1.3)
    p.tubo([(56, 42, .6), (57.5, 45, .6)], CUERO, sh=0); p.forma([(54.4 + e.w * .6, 45), (60 + e.w * .6, 45), (59.6 + e.w * .6, 51), (55 + e.w * .6, 51)], HIERRO, recta=True, sh=1.4)
    p.dy -= e.dy
    piernas(p, P, '#8a4a30', a=24.4, b=38, r=2.9, alta=0, suela='#f0e0c0')
    for x in (24.4, 38):
        p.tubo([(x + .7, 55, 3.2), (x + .4, 57, 3.1)], '#f0e4d0', sh=1); p.raya([(x - 3, 55), (x + 4, 55)], '#d8503c', 1)
    for x, xx in ((25.6, 24.6), (36.4, 37.8)):
        p.tubo([(x, 47, 4.2), (xx + .6, 51, 4)], '#7a6a54')
    p.dy += e.dy
    t = torso(p, CH, 8.8, 8, 8.8, y1=48); hebras(p, [[(30, 36), (30, 48)]], CH, 1); p.px(28, 40, '#f4e4c0'); p.px(28, 44, '#f4e4c0')
    p.forma([(33, 38), (38, 38), (38, 43), (33, 43)], '#e0b064', recta=True, sh=1)
    p.tubo([(22.6, 47, 1.4), (31, 48, 1.4), (39.8, 47, 1.4)], CUERO, sh=.7); p.px(30, 47, ORO, 3, 2)
    p.tubo([(37.6, 32, 1.3), (38.6, 38, 1.3), (39.6, 45, 1.3)], CUERO, sh=.6); p.tubo([(24, 32, 1.2), (23, 40, 1.2)], CUERO, sh=.6)
    brazo_b(p, e, CH, P, x=39.4, r=3, puno='#f4e4c0', reposo=((45, 38.6), (39.6, 41)))
    p.tubo([(22, 32, 2), (30, 35, 2.6), (38, 32, 2)], '#3ca0a0'); p.tubo([(36, 33, 1.8), (42, 35 - e.w, 2), (47 + e.w, 32, 1.6), (51 + e.w, 34 + e.w, .5)], '#3ca0a0')
    p.forma([(33, 15), (40, 15), (42, 22), (40, 29), (36, 27)], PE, sh=1.4)
    cabeza(p, P)
    p.forma([(18.6, 23), (18.6, 15), (30, 13), (38, 16), (38.6, 23), (35, 19.4), (31, 21), (27.6, 18.6), (24, 20.6), (22, 18.6)], PE, sh=1.4); hebras(p, [[(24, 18), (27, 16.6)], [(33, 17), (36, 19)]], PE, 5)
    cara(p, e, P, '#5a8a4c', PE); p.px(21, 25, '#f6e8d0', 3); p.px(22, 25, '#e0a890')  # tirita en la nariz
    p.forma([(19, 16.6), (19.6, 9), (27, 4.6), (36, 5.4), (41, 11), (41, 17), (30, 15)], '#7a5cae', sh=2.8, hi=1.5); p.raya([(31, 5), (30, 14)], '#7a5cae', .9, tono=1); p.forma([(22, 12.6), (25, 7.4), (28.4, 12.4)], '#f0c050', recta=True, sh=.8)
    p.forma([(10.4, 17.6), (14, 14), (24, 13), (31, 14.4), (28, 17), (18, 17.6)], '#5c4290', sh=1.2)
    y = -e.a
    p.tubo([(11, 60 + y, 1.1), (11.6, 40 + y, 1.2), (11, 24 + y, 1.5)], MADERA); p.ova(11, 22.6 + y, 2.5, 2.4, MADERA, sh=1); p.raya([(9, 28 + y), (13, 28 + y)], '#7a5cae', 1.4); p.tubo([(12, 29 + y, .8), (15 + e.w, 33 + y, .5)], '#7a5cae', sh=0)
    brazo(p, (23, 36), (17.6, 40), (11.8, 37 + y), CH, P, 3, puno='#f4e4c0')


def alfarera(p, e):  # barro hasta los codos y una vasija que por una vez le gusta
    P, TE, PE, CR = CANELA, '#c4563c', '#3a2030', '#f0dcb8'
    piernas(p, '#8a5444', '#5c3430', a=26, b=36.6)
    p.forma([(22, 42), (40, 42), (44, 51), (46 + e.w * .5, 57), (38, 58.4), (31, 57.6), (23, 58.6), (16, 57), (18, 50)], TE, sh=3.4); hebras(p, [[(38, 47), (41, 57)], [(21, 48), (19.4, 57)]], TE, 1); p.raya([(16, 55.6), (31, 56.4), (46, 55.6)], '#f0b04c', 1.2)
    p.dy += e.dy
    t = torso(p, '#e8a85c', 8.6, 7.4, 8.6, y1=47)
    p.forma([(24, 40), (27, 36), (35, 36), (38, 40), (39.4, 54), (31, 55.6), (23, 54)], CR, sh=2.4); p.tubo([(26, 31.6, .9), (28, 37, .9)], CR, sh=.5); p.tubo([(36, 31.6, .9), (34, 37, .9)], CR, sh=.5); p.raya([(23, 44), (39, 44)], '#a84434', 1.3)
    for q in ((33, 47, 3), (35, 51, 2), (29, 50, 3), (34, 40, 2)):
        p.px(q[0], q[1], '#b8785a', q[2], 2)
    if e.b:
        brazo_b(p, e, '#e8a85c', P, x=39, puno='#c87854')
    else:
        brazo(p, (39, 35), (44, 40.6), (37, 43), '#e8a85c', P, 3); p.raya([(39.6, 40.4), (40.6, 44.6)], ORO, 1.2)
    p.ova(38, 8.6, 6.4, 5.6, PE, sh=2.2, hi=1.2); hebras(p, [[(35, 7), (38, 5.4), (41, 8)]], PE, 5); p.tubo([(33, 4, .7), (45, 12, .7)], '#e8c070', sh=0); p.ova(45, 12, 1.2, 1.2, '#4cb0a8', sh=0)
    p.forma([(34, 15), (41, 16), (41, 26), (37, 27)], PE, sh=1.2)
    cabeza(p, P)
    p.ova(37.4, 28.4, 1.7, 1.9, ORO, sh=.7)
    p.forma([(18.6, 24), (18, 15), (28, 11), (38, 14), (38, 21), (33, 18.6), (27, 18), (22, 20.4)], PE, sh=1.4); p.raya([(21, 17.6), (25, 15.4)], PE, .9, tono=5); p.tubo([(19.6, 21, 1.3), (18.4, 26, 1.1), (19.4 - e.w * .4, 30, .4)], PE, sh=.7)
    cara(p, e, P, '#7a4a2c', PE, pestana=True); p.px(31, 28, '#d89a78', 3); p.px(32, 29, '#d89a78')
    PA = '#3ca098'
    p.forma([(17.6, 17), (19, 10), (27, 6.4), (36, 8), (41.6, 15), (40.6, 18), (33, 14.4), (25, 14)], PA, sh=2.2, hi=1.3)
    for q in ((21, 13), (25, 10), (29, 12), (33, 10), (37, 14), (23, 9)):
        p.px(*q, '#fbe8b0', 1, 1)
    p.tubo([(39, 17, 1.7), (44, 19, 1.8), (47 + e.w, 24, .5)], PA)
    # la vasija
    y = 41 - e.a
    v = p.forma([(12.4, y - 9), (20, y - 9), (20, y - 7), (18.6, y - 5), (24, y), (24.4, y + 5), (20, y + 10), (12, y + 10), (7.6, y + 5), (8, y), (13.6, y - 5), (12.2, y - 7)], '#d8764c', sh=3, hi=1.4)
    p.raya([(7, y + 1), (25, y + 1)], '#3a2030', 1, v); p.raya([(7, y + 6), (25, y + 6)], '#3a2030', 1, v)
    p.raya([(7.6, y + 5), (10.4, y + 2.4), (13, y + 5), (16, y + 2.4), (19, y + 5), (21.8, y + 2.4), (24.6, y + 5)], '#fbe8b0', 1.1, v, recta=True); p.raya([(12, y - 8), (20.4, y - 8)], PA, 1.6, v)
    p.tubo([(22.6, 36, 3), (24.6, 41, 2.9), (23, y + 7, 2.6)], '#e8a85c'); mano(p, 20, y + 8.4, P); p.raya([(24, y + 4.6), (25.6, y + 8)], ORO, 1.1)


def maestro(p, e):  # quieto como una piedra; solo se le mueve la barba
    P, BL, BA, NE = TRIGO, '#d8843c', '#f0eef6', '#6a2c3c'
    piernas(p, '#8a4a3c', '#c8a074', a=24, b=39, r=4.4)
    p.dy += e.dy
    t = torso(p, BL, 10.5, 9.4, 11, y1=51, sh=3.4)
    p.forma([(28, 31), (35, 31), (31.6, 40)], P, recta=True, sh=1); p.raya([(27, 31), (35, 45)], '#f4dca8', 1.4); p.raya([(36, 31), (30, 42), (27, 45)], '#f4dca8', 1.4)
    hebras(p, [[(23, 40), (24, 45)], [(39, 39), (38, 45)]], BL, 2)
    p.tubo([(21, 46.6, 1.7), (31, 47.6, 1.8), (41.4, 46.6, 1.7)], NE, sh=.8); p.tubo([(33, 48, 1.5), (35, 53, 1.6), (34.6 + e.w * .6, 57, 1.4)], NE, sh=.8); p.tubo([(34, 48, 1.4), (38, 52, 1.5), (39.4 + e.w * .6, 55, 1.4)], NE, sh=.8); p.px(35, 54, ORO, 2)
    brazo_b(p, e, BL, P, x=41, r=3.9, puno='#f4dca8', reposo=((46.6, 41), (38, 43.4)))
    for k in range(9):  # collar de cuentas
        g = np.pi * k / 8
        p.ova(30.6 + 8.4 * np.cos(g), 33 + 8 * np.sin(g), 1.5, 1.5, '#7a3c30' if k != 4 else '#4cb08c', sh=.6)
    p.ova(33.6, 7, 4.2, 4, BA, sh=1.6); p.tubo([(31, 10.4, 1.1), (36.6, 10.6, 1.1)], '#f4dca8', sh=0); p.tubo([(35, 5, 1.4), (40, 5, 1.2), (42 + e.w, 9, .4)], BA, sh=.8)
    cabeza(p, P, ancha=.6)
    p.forma([(34.6, 13), (39.6, 16), (40.6, 24), (38.6, 29), (36, 25), (35.6, 18)], BA, sh=1.4); p.forma([(21, 13.6), (27, 10.4), (35, 10.6), (38.4, 15), (32, 13.6), (26, 14.6)], BA, sh=1.2); p.raya([(25, 12.6), (32, 11.6)], BA, .8, tono=2)
    cara(p, e, P, '#5a4a3c', BA, boca=False, vieja=e.ojos != 'viva'); p.raya([(23, 16.6), (28, 16.2)], P, .8, tono=2)
    p.tubo([(24, 19.4, 1.1), (19.6, 19.6, 1.3), (16.4, 25 + e.w * .3, .4)], BA, sh=.6); p.tubo([(29, 19.4, 1.2), (34.6, 19.4, 1.4), (37.6, 26 + e.w * .3, .4)], BA, sh=.6)
    if e.boca:
        p.px(24, 29, BOCA, 3, 2)
    p.forma([(20, 30.4), (24, 30.6), (29, 30.4), (35, 27.4), (36, 32), (32.6, 41), (28 + e.w * .8, 48), (25, 42), (21.4, 36)], BA, sh=2.4, hi=1.2); hebras(p, [[(25, 33), (26.6, 42)], [(30, 33), (28.6, 43)]], BA, 2)
    p.tubo([(24.6, 27.4, 1.3), (20, 29.6, 1.5), (17, 35 + e.w * .5, .4)], BA, sh=.8); p.tubo([(26, 27.4, 1.3), (31, 29.4, 1.6), (34.6, 36 + e.w * .5, .4)], BA, sh=.8)
    # taza de té
    y = 41 - e.a
    brazo(p, (20.6, 36), (13.6, 41), (12.4, y + 3.6), BL, P, 3.9, puno='#f4dca8')
    p.forma([(7, y - 4), (16.6, y - 4), (15.4, y + 1.6), (8.4, y + 1.6)], '#4c9a7c', sh=1.6, recta=True); p.ova(11.8, y - 4, 4.8, 1.4, '#c8e07a', sh=0); p.px(9, y - 1, '#f4e8c0', 4)
    p.px(10 + e.w, y - 9, '#f8f8ff', 1, 2, suelto=True); p.px(13 - e.w, y - 12, '#f8f8ff', 1, 2, suelto=True); mano(p, 11.6, y + 3.4, P, 2.6)


def mensajera(p, e):  # alas en la gorra y en las botas, y la bolsa a reventar
    P, AZ, PE, OR = CLARA, '#3c6cc8', '#e8a840', '#f0b440'
    p.dy += e.dy
    p.forma([(36, 32), (42, 34), (50 + e.w, 42 - e.w), (54 + e.w, 49 - e.w), (46, 47), (38, 48)], '#e05a48', sh=2.4)
    p.dy -= e.dy
    piernas(p, '#f4ecdc', '#a8603c', a=24, b=38.4, r=2.8, alta=1)
    for x in (24, 38.4):
        p.forma([(x + 2, 57), (x + 6.4, 52 + e.w), (x + 8, 54), (x + 6.4, 56), (x + 7, 57.6), (x + 3, 59)], '#fbf8f4', sh=1)
    p.dy += e.dy
    p.forma([(23.4, 43), (38.6, 43), (41.4, 52), (31, 53.4), (20.6, 52)], AZ, sh=2.4); hebras(p, [[(27, 46), (26, 53)], [(35, 46), (36.6, 52)]], AZ, 1); p.raya([(20.6, 51), (31, 52.2), (41.4, 51)], OR, 1.1)
    t = torso(p, AZ, 8, 6.8, 7.6, y1=46)
    for y in (36, 39, 42):
        p.px(26, y, OR, 2); p.px(33, y, OR, 2); p.px(28, y, AZ, 5, 1, tono=5)
    p.raya([(24, 32), (39, 45)], CUERO, 2)
    if not e.b:
        brazo_b(p, e, AZ, P, x=38.4, r=2.8, puno=OR, guante='#fbf8f4', reposo=((44.4, 38), (47, 43.6)))
    # bolsa
    p.forma([(35, 44), (47, 43), (48, 53), (36, 54)], '#fbf4e0', recta=True, sh=0); p.forma([(33.6, 46), (46.6, 45), (47.6, 55), (35, 56)], CUERO, recta=True, sh=2); p.forma([(33.6, 46), (46.6, 45), (47, 49), (40.6, 51.4), (34, 50)], '#a86c44', recta=True, sh=1); p.px(40, 49, OR, 2, 3)
    p.forma([(24, 31), (38, 31), (36, 35.6), (31, 37), (25.6, 35.6)], '#e05a48', sh=1.4); p.ova(29, 35.6, 1.7, 1.7, OR, sh=.6)
    for k, y in enumerate((27, 31.4, 35.4, 39)):  # trenza al viento
        p.ova(41 + k * 2.2 + e.w * k * .3, y - e.w * k * .5, 2.8 - k * .25, 2.6, PE, sh=1.2)
    p.tubo([(49, 41 - e.w * 2, 1.3), (52 + e.w, 44 - e.w * 2, .4)], PE); p.px(48 + e.w, 40 - round(e.w * 2), '#e05a48', 2, 2)
    p.forma([(33, 14), (40, 15), (42, 22), (40, 28), (36, 27)], PE, sh=1.4)
    cabeza(p, P)
    p.forma([(18.6, 26), (18, 15), (30, 13), (38, 15), (38.6, 24), (35, 19.4), (31, 21.6), (27.4, 18.6), (24, 21.4), (21.6, 19), (20.6, 23)], PE, sh=1.5); hebras(p, [[(22, 18), (24, 16.6)], [(29, 18.6), (30, 16.6)], [(34, 17.4), (36.6, 20)]], PE, 5)
    cara(p, e, P, '#3c78d0', '#b87828', pestana=True)
    p.forma([(18.6, 15.6), (20, 8.6), (28, 5), (37, 6.4), (41, 12), (40.6, 16.6), (30, 14.6)], AZ, sh=2.6, hi=1.4); p.raya([(19, 14.4), (30, 13), (41, 15)], OR, 1.4)
    p.forma([(11, 17.4), (14.6, 14.4), (24, 13.6), (30, 15), (27, 17.2), (18, 17.8)], '#2c4c98', sh=1); p.px(24, 9, OR, 3, 2); p.px(25, 8, OR, 1, 4)
    p.forma([(35, 13), (38, 6.6), (45, 2 + e.w), (45.6, 5), (49, 4.6 + e.w), (47.4, 8), (49, 9.4), (44, 12), (39, 14.4)], '#fbf8f4', sh=1.6); hebras(p, [[(39, 10.6), (45, 6)], [(40, 12.4), (46, 9)]], '#fbf8f4', 2)
    # la carta
    y = 32 - e.a
    p.forma([(4, y - 5), (17, y - 7), (18.4, y + 2), (5.4, y + 4)], '#fbf4e0', recta=True, sh=1.2); p.raya([(4.4, y - 4.6), (11.6, y - .6), (17, y - 6.4)], '#c8a888', 1, recta=True); p.ova(11.6, y - .6, 1.7, 1.7, '#d83c4c', sh=.6)
    brazo(p, (23.4, 36), (18.6, 39.6), (15, y + 3.6), AZ, P, 2.8, puno=OR, guante='#fbf8f4')
    if e.b:  # por delante del pelo
        brazo_b(p, e, AZ, P, x=38.4, r=2.8, puno=OR, guante='#fbf8f4', reposo=((44.4, 38), (47, 43.6)))


def astrologa(p, e):  # un trozo de noche por capa
    P, NO, PE, LI = CANELA, '#4a3a94', '#c0a4f0', '#2c2560'
    p.dy += e.dy
    c = p.forma([(24, 32), (40, 32), (47, 44), (53 + e.w, 57), (43, 58.6), (31, 58), (19, 58.6), (12, 57), (17, 44)], LI, sh=3.4)
    for q in ((44, 46), (48, 54), (41, 54), (18, 52), (46, 50), (16, 56)):
        p.px(*q, '#ffe48a')
    p.px(44, 51, '#ffffff'); p.raya([(12, 56.6), (31, 57.6), (53, 56.6)], ORO, 1.1)
    p.dy -= e.dy
    for x in (26.4, 36):
        bota(p, x, '#6a3c78')
    p.dy += e.dy
    p.forma([(36, 16), (42, 20), (46 + e.w * .5, 33), (45 + e.w, 46), (40, 43), (35, 32)], PE, sh=2.2); hebras(p, [[(40, 24), (43, 34), (42.6, 42)]], PE, 5); hebras(p, [[(38, 26), (40.6, 38)]], PE, 1)
    p.forma([(24, 40), (38, 40), (42, 57), (31, 58.4), (20.6, 57)], NO, sh=3); t = torso(p, NO, 8, 6.8, 7.6, y1=46)
    p.forma([(28.4, 41), (34, 41), (36.4, 57), (27, 57.4)], '#e8dcf8', sh=1.4); p.px(31, 48, ORO); p.px(30, 49, ORO, 3); p.px(31, 50, ORO); p.px(30, 54, '#8a7ac8', 3)
    p.tubo([(23, 43.4, 1.3), (31, 44.6, 1.4), (39, 43.4, 1.3)], ORO, sh=.7); p.ova(30.6, 44.4, 1.8, 1.8, '#6ad0f0', sh=.6)
    p.forma([(22, 32), (31, 34.6), (40, 32), (38, 37), (31, 39.6), (24, 37)], ORO, sh=1.3); p.ova(30.6, 36, 1.7, 1.9, '#f07a9c', sh=.6)
    if not e.b:
        brazo_b(p, e, NO, P, x=38.6, r=3, puno=ORO, reposo=((45, 39.6), (43, 45.6)))
    p.forma([(17.6, 31), (17, 17), (30, 13), (40, 16), (41, 28), (37, 30), (35, 22), (22, 22), (20.6, 32)], PE, sh=1.8)
    cabeza(p, P)
    p.forma([(18.4, 28), (18, 15), (30, 12), (39, 15), (39.4, 27), (36, 21), (32, 17.6), (28, 20.6), (24, 18.4), (21, 21)], PE, sh=1.5); hebras(p, [[(21, 18), (24, 16.4)], [(30, 17.4), (31, 16)], [(35, 18), (37.6, 23)]], PE, 5)
    cara(p, e, P, '#8a5ad8', '#8a70c0', pestana=True); p.px(28, 19, '#ffe48a'); p.px(31, 28, '#ffe48a'); p.px(33, 27, '#ffe48a')
    p.px(37, 28, ORO, 1, 3)
    # sombrero caído con luna
    p.forma([(21, 14), (25, 6), (32, 2), (40, 2.6), (47, 6.6), (51 + e.w * .6, 13), (45, 11.4), (42, 14.6), (30, 13)], NO, sh=2.8, hi=1.5); p.tubo([(51 + e.w * .6, 13, .5), (51.4 + e.w, 16, .5)], ORO, sh=0); p.ova(51.4 + e.w, 18, 2, 2, '#ffe07a', sh=.8)
    p.forma([(11, 17.6), (18, 13.4), (30, 11.6), (43, 13), (50, 17.6), (42, 18.4), (30, 16.4), (19, 18.8)], NO, sh=1.4); p.raya([(12, 17.8), (20, 17.6), (30, 15.6), (42, 17.6), (49, 17.6)], ORO, .9)
    m = p.ova(31, 8, 3.2, 3.2, '#ffe07a', sh=0); p.ova(32.6, 7.2, 2.6, 2.6, NO, sh=0, hi=0, lin=0, en=m); p.px(38, 7, '#ffe48a'); p.px(42, 10, '#ffffff'); p.px(26, 10, '#ffffff'); p.px(36, 10, '#ffe48a')
    # bastón con un astrolabio
    y = -e.a
    p.tubo([(11.6, 60 + y, 1), (11.6, 28 + y, 1.1)], '#8a6ab8'); a = p.ova(11.6, 21 + y, 6.4, 6.4, ORO, sh=1.4); p.ova(11.6, 21 + y, 4.8, 4.8, LI, sh=0, hi=0); p.ova(11.6, 21 + y, 2.6, 2.6, '#7ad8f0', sh=1.2, hi=.8); p.raya([(6, 23.6 + y - e.w), (11, 22.6 + y), (17.4, 18 + y + e.w)], ORO, 1); g = 2 if e.w else 0; p.px(7 + g, 17 + y + g // 2, '#ffffff'); p.px(15, 24 + y - g, '#ffe48a')
    p.px(11, 13 + y, ORO, 1, 2, suelto=True)
    p.forma([(24, 33), (22, 39), (17, 46.6), (11.6, 45), (12, 39.6 + y), (17, 36)], NO, sh=2); p.raya([(11.6, 40 + y), (12, 45), (17, 46.4)], ORO, 1.2); mano(p, 11.6, 38.6 + y, P)
    if e.b:  # por delante del pelo
        brazo_b(p, e, NO, P, x=38.6, r=3, puno=ORO, reposo=((45, 39.6), (43, 45.6)))


def nino(p, e):  # todo le queda grande menos el valor
    P, AM, PE, GO = CLARA, '#f0b83c', '#8a5030', '#d0483c'
    y0 = 7
    p.dy += e.dy
    p.forma([(38, 37), (48, 38), (50, 45), (48, 53), (38, 53)], '#4a8ac8', sh=2.4); p.forma([(41, 46), (49.4, 46), (48.4, 52), (41, 52)], '#6aa8dc', recta=True, sh=1.2); p.ova(44, 38, 3, 2.6, '#a8784c', sh=1); p.ova(42.4, 36, 1.3, 1.3, '#a8784c', sh=.4); p.px(43, 38, '#241428')  # un oso asomado
    p.dy -= e.dy
    for x, d in ((37, 1), (27, -1)):
        p.tubo([(31 + d * 3, 52, 3.4), (x + .4, 56, 3)], '#4a62a0'); p.tubo([(x + .3, 57, 2.4), (x, 58, 2.4)], P, sh=.8); bota(p, x, '#5cae68', suela='#f4f0e4')
    p.px(26, 55, '#e8a048', 2, 2)
    p.dy += e.dy
    t = torso(p, AM, 8.4, 9, 9.6, y0=37, y1=53)
    for y in (43, 47.6):
        p.raya([(20, y), (31, y + 1), (42, y)], GO, 1.8, t)
    p.tubo([(37, 38, 1.2), (38, 45, 1.2)], '#2c5a94', sh=.5)
    brazo_b(p, e, AM, P, x=38, y=41, r=3, reposo=((43, 45), (42, 50))) if e.b else brazo(p, (38, 41), (43, 45), (42, 49.6), AM, AM, 3)
    BU = '#4cae78'
    cabeza(p, P, 29, 27, ancha=.6)
    p.forma([(19, 28), (18.4, 21), (30, 18), (39, 21), (39.6, 29), (36, 25), (32, 26), (28, 23.4), (25, 26), (22, 23.6)], PE, sh=1.4); p.raya([(22, 22.6), (26, 21.6)], PE, .9, tono=5)
    cara(p, e, P, '#6a4a30', PE, y=27)
    p.px(30, 32, '#e08a68'); p.px(32, 31, '#e08a68'); p.px(20, 31, '#e08a68')
    if not e.b:
        p.px(33, 31, '#a8e0ff', 1, 2)  # no está llorando
    p.px(22, 31, '#fbe8d0', 3); p.px(23, 31, '#e0a080')
    p.tubo([(20.6, 37, 2.2), (30, 39.6, 3), (39.4, 36.6, 2.2)], BU); p.tubo([(34, 39, 2.1), (37, 45, 2.3), (36 + e.w, 51, 2)], BU)
    for q in ((25, 39), (31, 40), (36, 38), (36, 44), (36, 48)):
        p.px(*q, '#d8f0b0', 1, 2)
    p.forma([(17, 21.6), (18, 13), (25, 8), (34, 8), (41, 13.6), (42.4, 21.6), (30, 18)], GO, sh=3, hi=1.6); hebras(p, [[(23, 18), (25, 10)], [(30, 17), (30, 9)], [(37, 18), (35, 10)]], GO, 1)
    p.tubo([(17.4, 21, 2.1), (29, 18.6, 2.4), (42, 21, 2.1)], '#f4ead8', sh=1.2); hebras(p, [[(x, 17 + abs(x - 29) * .16), (x, 22 + abs(x - 29) * .16)] for x in (21, 25, 29, 33, 37)], '#f4ead8', 2)
    p.ova(31 + e.w * .8, 6, 4.2, 4, '#f4ead8', sh=1.6); p.px(29, 4, '#ffffff', 2)
    # espada de madera
    y = -e.a
    p.forma([(9.4, 43 + y), (8.6, 27 + y), (11, 23.6 + y), (13.4, 27 + y), (13, 43 + y)], '#d0a068', recta=True, sh=1.2); p.raya([(11, 27 + y), (11.2, 41 + y)], '#d0a068', .8, tono=2); p.tubo([(7.4, 43.6 + y, 1.3), (15.4, 43.6 + y, 1.3)], '#8a5838', sh=.6); p.tubo([(11.4, 45 + y, 1), (11.6, 50 + y, 1)], '#8a5838')
    brazo(p, (23, 42), (18, 46), (12.4, 47 + y), AM, P, 3)


def capitana(p, e):  # casaca de rescates, casco con cresta y medio siglo de incendios
    P, RO, PE, AZ = CAFE, '#b8343c', '#f4eef4', '#2e3c68'
    p.dy += e.dy
    p.forma([(36, 32), (43, 35), (50 + e.w, 50), (54 + e.w * 1.6, 57), (45, 56), (37, 58), (33, 44)], AZ, sh=3); hebras(p, [[(41, 40), (47, 54)]], AZ, 1); p.raya([(37, 57), (45, 55), (54 + e.w * 1.6, 56)], ORO, 1.1)
    p.dy -= e.dy
    piernas(p, '#e8e0d4', '#3a2c38', a=23.6, b=39, r=3.4, alta=3, suela=ORO)
    p.dy += e.dy
    p.forma([(22, 44), (40, 44), (43, 55), (36, 53.6), (31, 47), (26, 53.6), (18.6, 55)], RO, sh=2.4); p.raya([(18.8, 54), (26, 52.6), (31, 47)], ORO, 1); p.raya([(43, 54), (36, 52.6), (31, 47)], ORO, 1)
    t = torso(p, RO, 9.8, 8.4, 9, y1=48)
    p.forma([(26, 32), (36, 32), (35, 45), (27, 45)], '#d04a48', sh=1.2)
    for y in (35, 38.4, 41.8):
        p.raya([(26, y), (36, y)], ORO, 1.1)
    p.tubo([(22, 46, 1.7), (31, 47.4, 1.7), (40.6, 46, 1.7)], '#4a3040', sh=.7); p.px(29, 46, ORO, 4, 3); p.px(30, 47, '#4a3040', 2)
    p.ova(40, 50, 4, 4.4, '#e0c088', sh=1.4); p.ova(40, 50, 1.7, 2, '#7a5a3c', sh=0, hi=0); hebras(p, [[(37, 48), (39, 47)], [(37, 52), (39, 54)]], '#e0c088', 1)  # cuerda
    if not e.b:
        brazo_b(p, e, RO, P, x=40.6, r=3.4, puno=ORO, guante='#f0e4d0', reposo=((46.6, 39.6), (42, 45)))
    p.ova(41.4, 33.6, 4, 2.6, ORO, sh=1.2)
    for x in (39, 41, 43):
        p.px(x, 36, ORO, 1, 2)
    p.tubo([(38, 23, 3), (45, 26, 3.6), (48 + e.w * .6, 34, 3.2), (45 + e.w, 43, .5)], PE); hebras(p, [[(43, 26), (46.6, 33), (46, 39)]], PE, 2)
    p.forma([(34, 15), (40, 16), (40.6, 25), (37, 26.6)], PE, sh=1.2)
    cabeza(p, P)
    p.forma([(18.6, 23), (18.6, 15), (30, 13), (37.6, 16), (37, 21), (32, 18.4), (26, 20), (22, 18.6)], PE, sh=1.2)
    cara(p, e, P, '#e08a3c', PE, serio=True, pestana=True)
    p.px(33, 18, mezcla(P, '#f8c0a0', .5), 1, 2); p.px(34, 25, mezcla(P, '#f8c0a0', .5), 1, 3)  # cicatriz
    p.px(37, 27, ORO, 1, 2)
    # casco
    CA = '#e0a03c'
    p.forma([(24, 7), (27, 1.6), (36, 1.4), (44, 6), (47 + e.w * .5, 14), (45, 21), (41.6, 14)], '#e0483c', sh=2.2, hi=1.2); hebras(p, [[(32, 5), (34, 2.6)], [(38, 8), (41, 5)], [(42, 12.6), (45, 11)]], '#e0483c', 1)
    p.forma([(18.6, 16), (20, 8.6), (28, 5), (36, 7), (41.4, 13), (41.6, 18.6), (30, 15)], CA, sh=2.8, hi=1.4); p.tubo([(24, 7.6, .9), (32, 6.4, 1.2), (40, 13, .9)], '#c07c2c', sh=.5)
    p.forma([(14, 18.4), (18, 14.6), (30, 13), (40, 15), (45.6, 21), (39, 19.6), (29, 16.4), (20, 18)], '#c07c2c', sh=1.2)
    p.forma([(22, 8), (28, 8), (28, 12), (25, 15), (22, 12)], '#b8343c', recta=True, sh=.8); p.px(24, 10, '#ffe07a', 2, 2); p.px(24, 9, '#ffe07a')
    # hacha de rescate
    y = -e.a
    p.tubo([(11.4, 57 + y, 1.2), (11.4, 20 + y, 1.2)], MADERA); p.forma([(12, 19.6 + y), (6.6, 18 + y), (3, 15.6 + y), (3, 28.6 + y), (6.6, 26 + y), (12, 25 + y)], '#b8c0d4', recta=True, sh=2); p.raya([(3.6, 17 + y), (3.6, 27.4 + y)], '#b8c0d4', 1.1, tono=5); p.forma([(12, 20 + y), (18.6, 22.4 + y), (12, 25 + y)], '#b8c0d4', recta=True, sh=1); p.forma([(9.6, 18 + y), (13.4, 18 + y), (13.4, 27 + y), (9.6, 27 + y)], '#c83c3c', recta=True, sh=1)
    p.raya([(10, 52 + y), (13, 52 + y)], '#c83c3c', 1.6)
    p.ova(21, 33.6, 3.6, 2.5, ORO, sh=1.1); brazo(p, (21.6, 37), (17, 41), (12, 38 + y), RO, P, 3.4, puno=ORO, guante='#f0e4d0')
    if e.b:  # por delante del pelo
        brazo_b(p, e, RO, P, x=40.6, r=3.4, puno=ORO, guante='#f0e4d0', reposo=((46.6, 39.6), (42, 45)))


def tasadora(p, e):  # moño con agujas, monóculo y una balanza que no se ha equivocado nunca
    P, VE, PE, MA = TRIGO, '#1f7a74', '#dcd6ee', '#f2e6cc'
    p.dy += e.dy
    p.forma([(24, 40), (39, 40), (45 + e.w * .6, 57), (38, 58.8), (30, 59), (20, 58.4), (15, 57)], VE, sh=3.2)
    p.dy -= e.dy
    for x in (25.4, 36):
        bota(p, x, '#7a3450')
    p.dy += e.dy
    p.forma([(23.6, 40), (39, 40), (43.6 + e.w * .5, 55), (36, 57), (30, 57.4), (22, 56.6), (17, 55.4)], VE, sh=3); hebras(p, [[(36, 46), (39, 55)], [(25, 47), (21.6, 55)]], VE, 1)
    p.forma([(28, 42), (34, 42), (36, 56.4), (30, 57), (26, 56.4)], MA, sh=1.4); p.raya([(17.4, 54), (24, 55.4)], ORO, 1.2); p.raya([(36.6, 55.6), (43.4, 53.6)], ORO, 1.2)
    for y in (46, 50):
        p.px(30, y, ORO, 2, 2)
    torso(p, VE, 8.8, 7, 8, y1=47)
    p.tubo([(23, 44.4, 1.4), (31, 45.8, 1.5), (39, 44.4, 1.4)], '#c8506c', sh=.7); p.forma([(35, 45), (39, 45), (39.6 + e.w * .5, 53), (36.4, 52)], '#c8506c', sh=1)
    if not e.b:
        brazo_b(p, e, VE, P, x=39, r=3, puno=ORO, reposo=((45.4, 39.6), (41.4, 45)))
    p.tubo([(21.6, 34, 3), (27, 37.6, 3), (31, 39, 2.6)], MA, sh=1.6); p.tubo([(40.6, 34, 3), (36, 37.6, 3), (31, 39, 2.6)], MA, sh=1.6); p.ova(31, 39.4, 2.1, 2.3, '#e0506c', sh=.8); p.px(30, 38, '#ffffff')
    # moño alto, con dos agujas cruzadas
    p.tubo([(24, 1.6, .8), (42, 12, .8)], ORO, sh=.4); p.tubo([(43, 2.4, .8), (28, 12, .8)], '#c8506c', sh=.4); p.ova(43.4, 2.6, 1.6, 1.6, '#6ad8d0', sh=.6); p.ova(24, 2, 1.5, 1.5, '#ffe07a', sh=.6)
    p.ova(34, 6.6, 6.6, 5.4, PE, sh=2.2, hi=1.3); hebras(p, [[(30, 8), (33, 4), (37, 4.6)], [(31, 10), (36, 8), (38, 5)]], PE, 2, .9)
    p.forma([(17.6, 25), (17.4, 16), (24, 11), (34, 10), (41, 15), (41.6, 25), (38, 28)], PE, sh=2.2)
    cabeza(p, P)
    p.forma([(18.4, 24), (18, 16), (24, 11.4), (33, 10.6), (39.6, 15), (39, 22), (35, 18.4), (29, 15.6), (24, 18.4), (21, 20)], PE, sh=1.6); hebras(p, [[(22, 18), (28, 13)], [(28, 15), (32, 12)], [(35, 18), (35, 13)]], PE, 2, .8); p.raya([(20, 16), (26, 12.4)], PE, .9, tono=5)
    p.tubo([(37.6, 20, 1.2), (39 + e.w * .4, 25, 1.2), (38 + e.w * .8, 30, .4)], PE, sh=.8)
    cara(p, e, P, '#2a8a80', '#a49ac0', pestana=True)
    p.raya([(33, 27), (32, 29)], P, .8, tono=2)
    for q in ((29, 21), (34, 21), (29, 25), (34, 25)):  # monóculo
        p.px(*q, ORO)
    p.px(30, 20, ORO, 4); p.px(30, 26, ORO, 4); p.px(28, 22, ORO, 1, 3); p.px(35, 22, ORO, 1, 3); p.raya([(35.6, 26), (37.4, 31), (36, 35)], ORO, .9)
    p.px(36, 28, '#6ad8d0', 1, 2)
    # la balanza: sus platillos suben y bajan
    y, k = -e.a, 1.6 if e.w else -1.6
    brazo(p, (22.4, 36.4), (18, 45), (11.4, 44 + y), VE, P, 3, puno=ORO)
    p.tubo([(11, 46 + y, 1), (11, 27 + y, 1)], ORO, sh=.5); p.ova(11, 25 + y, 1.9, 1.9, '#e0506c', sh=.7)
    p.tubo([(4, 29 + y + k, .9), (11, 28.4 + y, 1.2), (18, 29 + y - k, .9)], ORO, sh=.5)
    for x, d, c in ((4, k, '#8ad8f0'), (18, -k, '#f08a6a')):
        yy = 29 + y + d
        p.ova(x, yy + 5.4, 2.2, 2.3, c, sh=1, hi=.8); p.raya([(x, yy), (x, yy + 5)], ORO, .9); p.forma([(x - 3.8, yy + 6.8), (x + 3.8, yy + 6.8), (x + 2.2, yy + 9.8), (x - 2.2, yy + 9.8)], ORO, sh=1)
    mano(p, 11.4, 44 + y, P)
    if e.b:  # por delante del pelo
        brazo_b(p, e, VE, P, x=39, r=3, puno=ORO)


def trotamundos(p, e):  # abrigo de retales, una bota de cada par y alguien que mira desde la maleta
    P, AB, PE, BU = CLARA, '#d8763c', '#3cb8b0', '#f4c84c'
    p.dy += e.dy
    p.forma([(24, 41), (40, 41), (46 + e.w * .8, 55), (39, 54), (35, 49), (28, 49), (24, 54.4), (17, 55)], AB, sh=2.8)
    p.dy -= e.dy
    for x, d, c, cb in ((37.6, 1.5, '#5a5488', '#b84050'), (25, -1.5, '#5a5488', '#3c7ab8')):
        p.tubo([(31 + d * 2, 47, 3.8), (x + .8, 53, 3.2), (x + .4, 57, 2.8)], c); bota(p, x, cb, 2, suela=HUESO)
    p.dy += e.dy
    t = torso(p, AB, 9, 8, 9, y1=49)
    for q, c in (([(22, 41), (27, 40), (27.6, 46), (22, 47)], '#7a5cb8'), ([(34, 43), (40, 42), (40.6, 48), (35, 49)], '#4a9a5c'), ([(35, 34), (39.6, 35), (39, 39.6), (35, 39)], '#d84860')):  # retales con sus puntadas
        p.forma(q, c, recta=True, sh=1, en=t); p.px(q[0][0], q[0][1] + 1, HUESO); p.px(q[0][0] + 2, q[2][1] - 1, HUESO); p.px(q[1][0] - 2, q[0][1] + 2, HUESO)
    p.forma([(27.4, 32), (34, 32), (33.4, 45), (30.6, 48.6), (28, 45)], HUESO, sh=1.3); p.raya([(28, 38), (33.6, 38)], '#4a78b8', 1.3); p.raya([(28, 42), (33.4, 42)], '#4a78b8', 1.3)
    p.raya([(24, 32), (36, 46)], CUERO, 1.7)
    if not e.b:
        brazo_b(p, e, AB, P, x=39.6, r=3.2, puno='#7a5cb8', reposo=((46, 39.6), (42.4, 45)))
    # bufanda de dos colores al viento
    p.tubo([(38, 33.6, 2.4), (45, 35 + e.w * .6, 2.4), (50, 39 - e.w, 2.2)], '#d84860', sh=1.1); p.tubo([(50, 39 - e.w, 2.3), (54, 43 - e.w * 1.6, 1.9)], BU, sh=1)
    p.tubo([(22.6, 32.6, 2.5), (30, 35.4, 2.8), (38.4, 32.6, 2.5)], BU, sh=1.4); p.raya([(26, 32.6), (26.4, 37)], '#d84860', 1.8); p.raya([(33.6, 33), (33.4, 37.4)], '#d84860', 1.8)
    # pelo de punta
    p.forma([(17, 24), (13.6, 15), (18.6, 15), (17, 6.6), (24, 9.4), (27, 1.8), (32, 7.6), (39, 2.6), (39.6, 9.4), (47, 9), (43.6, 15.4), (47, 21), (42, 22), (41, 29), (36, 26)], PE, sh=2.6, hi=1.3, recta=True)
    cabeza(p, P)
    p.forma([(18.4, 25), (18, 16), (24, 12), (34, 11), (40, 16), (39.6, 25), (36.6, 23), (35, 18.6), (32.4, 21), (30, 17.6), (27, 21), (24.6, 17.8), (22, 21.4), (20.6, 19.6)], PE, sh=1.6)
    hebras(p, [[(20, 13), (22, 10.6)], [(27, 9), (28, 4.6)], [(36, 9), (38, 5)], [(41, 13), (44.4, 11)]], PE, 5, .9); hebras(p, [[(25, 16), (26.4, 12)], [(33, 17), (33.4, 12.6)], [(38, 20), (37.4, 15)]], PE, 1, .8)
    cara(p, e, P, '#b8602c', '#1f7a78')
    p.px(33, 25, '#d88a5c'); p.px(35, 26, '#d88a5c'); p.px(22, 25, '#d88a5c'); p.px(37, 28, ORO, 1, 2)
    # anteojos de camino sobre la frente
    p.tubo([(18, 15.4, 1.2), (28, 13.4, 1.4), (40, 15.6, 1.2)], CUERO, sh=.6)
    for x in (23.6, 31.6):
        p.ova(x, 13.8, 3.5, 3.1, ORO, sh=1); p.ova(x, 13.8, 2.1, 1.8, '#8ae0f0', sh=0, hi=0); p.px(x - 1, 12.6, '#ffffff')
    # maleta con pegatinas, agujeros para respirar y un par de ojos
    y = 42 - e.a
    p.tubo([(9, y, 1), (10, y - 3.4, 1), (16, y - 3.4, 1), (17, y, 1)], CUERO, sh=.5)
    p.forma([(3.6, y), (22, y), (22, y + 14.4), (3.6, y + 14.4)], '#a8623c', recta=True, sh=2, hi=1.2); p.raya([(3.6, y + 1), (22, y + 1)], ORO, 1); p.raya([(3.6, y + 13.4), (22, y + 13.4)], ORO, 1)
    p.forma([(6, y + 3), (14, y + 3), (14, y + 8), (6, y + 8)], '#2a1c38', recta=True, sh=0, hi=0)
    if e.w and not e.b:
        p.px(8, y + 5, '#ffe07a', 2); p.px(11, y + 5, '#ffe07a', 2)
    else:
        for x in (8, 11):
            p.px(x, y + 4, '#ffe07a', 2, 3)
    p.ova(18, y + 5.6, 2, 2, '#d84860', sh=.6); p.px(16, y + 10, '#5ac0d8', 4, 2); p.px(6, y + 10, '#8ad06a', 3, 2); p.px(11, y + 10, BU, 2, 2)
    brazo(p, (22.4, 36), (17.6, 38.6), (13.2, y - 3), AB, P, 3.2, puno='#7a5cb8')
    if e.b:  # por delante del pelo
        brazo_b(p, e, AB, P, x=39.6, r=3.2, puno='#7a5cb8')


GENTE = {f.__name__: f for f in (pescador, topera, pajarera, cuidadora, mercader, cerrajera, cocinero, guardabosques, bolero, retratista, confitero, tahur, caminante, alfarera, maestro, mensajera, astrologa, nino, capitana, tasadora, trotamundos)}

REPOSO = [dict(), dict(w=1), dict(dy=1, w=1), dict(dy=1)]
ACCION = [dict(b='saluda', boca='abierta', a=1), dict(b='saluda2', boca='abierta', a=1, w=1), dict(b='viva', boca='abierta', ojos='viva', a=3), dict(b='viva', boca='abierta', ojos='viva', a=2, dy=1, w=1)]


def fotograma(f, q):
    p = Pincel()
    f(p, SimpleNamespace(**{'dy': 0, 'w': 0, 'ojos': '', 'boca': '', 'b': '', 'a': 0, **q}))
    return p.hoja()


def hojas(q):
    k, f, fuera = q
    for n, F in (('', REPOSO), ('_accion', ACCION)):
        Image.fromarray(np.concatenate([fotograma(f, x) for x in F], 1)).save(fuera / f'{k}{n}.png', optimize=True)


if __name__ == '__main__':
    fuera = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).resolve().parents[1] / 'entrenadores/sprites'
    todos = {'profesor': profesor, 'enfermera': enfermera, **{'vecino_' + k: f for k, f in GENTE.items()}}
    L = [(k, f, fuera) for k, f in todos.items() if len(sys.argv) < 3 or k.removeprefix('vecino_') in sys.argv[2:]]
    with Pool() as pool:
        pool.map(hojas, L, 1)
    print(f'{len(L)} personas')

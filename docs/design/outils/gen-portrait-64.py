# Portrait de dialogue 64×64, vue 3/4 tournée vers la droite (vers le texte).
# Palette et cahier des charges donnés par quentin (6 déc). Pas d'anticrénelage, contour 1 px automatique.
# Sortie = planche 192×64 : image 0 normale, 1 bouche entrouverte, 2 clignement.
# Usage : python gen-portrait-64.py <sortie.png> [apercu_x5.png]
from PIL import Image, ImageDraw
import sys
PAL = {
  'o': '#141017',
  'H': '#6e4427', 'h': '#8f5c38', 'D': '#462918', 'X': '#2e1910',
  'S': '#f0b992', 's': '#d69370', 'r': '#b36954',
  'B': '#52321e', 'b': '#331d12', 'T': '#734a30',
  'G': '#1a1820', 'g': '#3c3a47', 'L': '#d6e6f5',
  'I': '#4a2c1a', 'P': '#141017', 'E': '#f5f7fa',
  'V': '#368042', 'v': '#22542b', 'w': '#4ea359',
  'N': '#1e2b45', 'n': '#121b2e', 'm': '#314366',
  'W': '#f2f4f8', 'U': '#c4cbd9',
  'C': '#9ba5b8', 'K': '#e6ecf5',
}
KEYS = list(PAL)
IDX = {k: i + 1 for i, k in enumerate(KEYS)}  # 0 = transparent
T = 64
img = Image.new('P', (T, T), 0)
d = ImageDraw.Draw(img)
def poly(pts, c): d.polygon(pts, fill=IDX[c])
def rect(x0, y0, x1, y1, c): d.rectangle([x0, y0, x1, y1], fill=IDX[c])
def px(x, y, c): img.putpixel((x, y), IDX[c])
def line(pts, c): d.line(pts, fill=IDX[c])

# ---------- BUSTE ----------
# Veste verte : épaules larges, coupées en bas
poly([(3, 63), (6, 55), (12, 51), (22, 49), (42, 49), (52, 51), (58, 55), (61, 63)], 'V')
poly([(3, 63), (6, 55), (10, 52), (8, 63)], 'v')            # ombre bras gauche (côté dos)
poly([(52, 52), (58, 55), (61, 63), (56, 63)], 'w')          # reflet épaule droite (face à la lumière)
line([(14, 63), (16, 56)], 'v'); line([(50, 63), (49, 57)], 'v')  # plis
# Capuche marine : entoure l'arrière du cou, repose sur les épaules
poly([(15, 50), (20, 46), (28, 45), (30, 49), (24, 54), (18, 63), (12, 63), (13, 55)], 'N')
poly([(15, 50), (20, 46), (24, 46), (19, 52), (16, 63), (12, 63), (13, 55)], 'n')
poly([(40, 47), (46, 48), (50, 53), (47, 63), (42, 63), (43, 54)], 'N')
line([(46, 49), (49, 54)], 'm')
# Sweat ouvert sur le devant (bandes marine de chaque côté du t-shirt)
poly([(24, 54), (28, 50), (30, 63), (20, 63)], 'N')
poly([(40, 51), (43, 54), (42, 63), (38, 63)], 'N')
line([(26, 55), (24, 63)], 'n')
# Revers de la veste (col) sur les épaules et la poitrine
poly([(12, 51), (18, 49), (20, 63), (16, 63)], 'V'); line([(18, 50), (20, 63)], 'v')
poly([(46, 50), (52, 52), (48, 63), (44, 63)], 'V'); line([(46, 51), (44, 63)], 'w')
# T-shirt blanc col rond
poly([(29, 50), (39, 50), (40, 63), (29, 63)], 'W')
line([(29, 51), (29, 63)], 'U'); line([(30, 50), (38, 50)], 'U')
# Chaîne en V + pendentif rectangulaire
for x, y in [(30, 51), (31, 52), (32, 53), (33, 54), (38, 51), (37, 52), (36, 53), (35, 54)]: px(x, y, 'C')
rect(33, 55, 35, 57, 'K'); px(35, 57, 'C'); px(33, 55, 'E')

# ---------- COU ----------
poly([(26, 42), (38, 42), (39, 50), (28, 50)], 'S')
poly([(26, 42), (38, 42), (38, 45), (27, 46)], 'r')          # ombre portée de la mâchoire
line([(28, 49), (29, 50)], 's')

# ---------- TÊTE ----------
# Crâne + visage (le visage avance vers la droite)
poly([(17, 22), (22, 16), (40, 15), (46, 20), (48, 27), (48, 33), (50, 36), (48, 38), (47, 42), (43, 46), (36, 47), (29, 45), (22, 40), (18, 33)], 'S')
# Ombre douce sur le côté gauche du visage (vers l'oreille)
poly([(24, 26), (30, 25), (29, 40), (25, 39)], 's')
# Oreille (côté gauche du visage)
poly([(18, 28), (22, 27), (24, 30), (23, 36), (20, 37), (18, 34)], 'S')
poly([(20, 30), (22, 30), (22, 34), (20, 35)], 'r')
px(19, 29, 's'); px(19, 36, 's')
# Nez en 3/4 : dépasse à droite, ombre portée à gauche/dessous
poly([(47, 32), (49, 34), (51, 37), (48, 38), (46, 37)], 'S')
line([(45, 34), (45, 37)], 's'); px(46, 38, 's'); px(47, 38, 'r'); px(48, 38, 'r')

# ---------- BARBE ----------
poly([(22, 36), (24, 38), (27, 36), (29, 40), (33, 41), (38, 39), (46, 38), (48, 39), (47, 42), (43, 46), (36, 48), (29, 46), (24, 42)], 'B')
poly([(24, 38), (27, 36), (29, 40), (27, 44), (24, 42)], 'b')   # ombre côté joue
line([(22, 32), (22, 36)], 'B'); line([(23, 31), (23, 37)], 'T')  # favoris jusqu'à l'oreille
line([(30, 41), (34, 42)], 'T')
# Moustache taillée + petit sourire
line([(39, 39), (48, 39)], 'B'); line([(40, 40), (47, 40)], 'b')
line([(41, 42), (45, 42)], 'b'); px(46, 41, 'b'); px(40, 41, 'b')  # petit sourire calme
line([(42, 43), (44, 43)], 'r')
line([(33, 46), (40, 46)], 'b')

# ---------- LUNETTES (monture épaisse 2 px) ----------
# verre proche (gauche, plus grand) et verre lointain (droite, raccourci par le 3/4)
rect(28, 25, 39, 33, 'G'); rect(30, 27, 37, 31, 'S')
rect(41, 25, 47, 33, 'G'); rect(43, 27, 46, 31, 'S')
px(28, 25, 'g') if False else None
rect(40, 27, 40, 28, 'G')                                # pont
line([(21, 28), (27, 27)], 'G'); line([(21, 29), (27, 28)], 'G')  # branche épaisse vers l'oreille
line([(29, 25), (38, 25)], 'g'); line([(42, 25), (46, 25)], 'g')  # reflet monture (haut)
px(28, 26, 'g'); px(41, 26, 'g')
# yeux bruns qui regardent vers la droite
rect(33, 28, 36, 30, 'E'); rect(35, 28, 36, 30, 'I'); px(36, 29, 'P'); px(35, 28, 'E')
rect(44, 28, 46, 30, 'E'); rect(45, 28, 46, 30, 'I'); px(46, 29, 'P'); px(45, 28, 'E')
px(30, 27, 'L'); px(31, 27, 'L'); px(30, 28, 'L')        # reflet clair sur le verre
px(43, 27, 'L')
# Sourcils fournis, détendus
line([(29, 23), (38, 23)], 'B'); line([(30, 22), (37, 22)], 'B'); line([(31, 21), (36, 21)], 'T')
line([(41, 23), (47, 23)], 'B'); line([(42, 22), (46, 22)], 'T')

# ---------- CHEVEUX ----------
poly([(15, 30), (14, 22), (16, 15), (21, 9), (30, 6), (40, 6), (48, 10), (51, 16), (49, 22), (46, 20), (40, 18), (30, 19), (24, 21), (21, 26), (19, 30)], 'H')
# pointes irrégulières vers le haut et les côtés
spikes = [
  [(14, 18), (9, 12), (17, 13)], [(16, 12), (14, 5), (21, 9)], [(20, 9), (21, 1), (26, 7)],
  [(25, 7), (29, 0), (31, 6)], [(30, 6), (36, 1), (37, 6)], [(36, 6), (43, 2), (42, 8)],
  [(41, 7), (49, 5), (46, 11)], [(46, 10), (54, 10), (49, 15)], [(49, 15), (55, 17), (50, 20)],
]
for s in spikes: poly(s, 'H')
# volumes / mèches : ombres et ombres profondes
# mèches : traits d'ombre de la base vers la pointe de chaque pic
for (x0, y0, x1, y1) in [(15, 22, 11, 13), (19, 17, 16, 7), (23, 15, 22, 4), (28, 14, 28, 3), (33, 13, 35, 4),
                         (38, 13, 42, 4), (43, 14, 48, 7), (46, 17, 52, 11), (47, 20, 53, 17)]:
  line([(x0, y0), (x1, y1)], 'D')
  line([(x0 + 1, y0 + 2), (x0 + (x1 - x0) // 2 + 1, y0 + (y1 - y0) // 2 + 2)], 'X')
for s in [[(15, 27), (17, 22), (18, 30)], [(48, 17), (50, 19), (47, 20)], [(25, 17), (27, 19), (23, 20)]]:
  poly(s, 'X')
# reflets
for (x0, y0, x1, y1) in [(21, 14, 21, 5), (26, 13, 26, 4), (31, 12, 32, 4), (36, 12, 39, 5), (41, 13, 45, 7), (17, 18, 14, 11)]:
  line([(x0, y0), (x1, y1)], 'h')
# mèches qui retombent sur le front
poly([(30, 18), (36, 17), (33, 21)], 'H'); poly([(38, 17), (44, 18), (40, 21)], 'H')
px(33, 20, 'D'); px(40, 20, 'D')
# tempe courte autour de l'oreille
poly([(16, 26), (21, 25), (22, 28), (17, 31)], 'D')

# ---------- BOUCHE (retouche finale) : moustache, lèvre, petit sourire ----------
for x in range(39, 49): px(x, 38, 'B')
for x in range(40, 48): px(x, 39, 'b')
for x in range(41, 47): px(x, 40, 'r')       # lèvre inférieure
px(40, 40, 'b'); px(47, 40, 'b')              # coins
px(47, 39, 'B'); px(48, 39, 'b')              # coin relevé = sourire
for x in range(40, 48): px(x, 41, 'B')
for x in range(42, 46): px(x, 42, 'T')        # transition sous la lèvre

# ---------- CONTOUR 1 px continu + export ----------
def finaliser(im):
  g = [[im.getpixel((x, y)) for x in range(T)] for y in range(T)]
  out = Image.new('RGBA', (T, T), (0, 0, 0, 0))
  for y in range(T):
    for x in range(T):
      i = g[y][x]
      if i == 0 and any(0 <= x + dx < T and 0 <= y + dy < T and g[y + dy][x + dx]
                        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
        i = IDX['o']
      if i:
        c = PAL[KEYS[i - 1]]
        out.putpixel((x, y), tuple(int(c[j:j + 2], 16) for j in (1, 3, 5)) + (255,))
  return out

base = img.copy()
# Image 1 : bouche entrouverte (pendant que le texte s'écrit)
img = base.copy(); d = ImageDraw.Draw(img)
for x in range(41, 47): px(x, 40, 'P')
for x in range(41, 47): px(x, 41, 'r')
bouche = img
# Image 2 : clignement des yeux (paupières fermées derrière les verres)
img = base.copy(); d = ImageDraw.Draw(img)
rect(30, 27, 37, 31, 'S'); rect(43, 27, 46, 31, 'S')
line([(33, 30), (36, 30)], 'b'); line([(44, 30), (46, 30)], 'b')
line([(33, 29), (36, 29)], 's'); line([(44, 29), (46, 29)], 's')
px(30, 27, 'L'); px(31, 27, 'L'); px(30, 28, 'L'); px(43, 27, 'L')
cligne = img

planche = Image.new('RGBA', (T * 3, T), (0, 0, 0, 0))
for i, im in enumerate((base, bouche, cligne)):
  planche.alpha_composite(finaliser(im), (i * T, 0))
planche.save(sys.argv[1])  # 192×64 : 0 normal | 1 bouche | 2 clignement
if len(sys.argv) > 2:
  f = Image.new('RGBA', planche.size, (24, 35, 61, 255)); f.alpha_composite(planche)
  f.resize((T * 3 * 5, T * 5), Image.NEAREST).save(sys.argv[2])

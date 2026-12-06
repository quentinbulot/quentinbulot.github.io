# Portrait de Quentin pour les dialogues : 48×48, buste de face, palette exacte de gen-perso.py.
# Dessiné par formes simples (lignes de pixels), puis contour automatique autour de la silhouette.
# Usage : python gen-portrait.py <fichier_sortie.png> [apercu_x6.png]
from PIL import Image
import sys
COUL = {
  'o': '#1a1826',                                  # contour
  'H': '#6b442a', 'h': '#8c5d3c', 'D': '#452918',  # cheveux (base, reflet, ombre)
  'S': '#f0c09d', 's': '#d49b76',                  # peau
  'G': '#1e1718', 'L': '#d9e6f2', 'E': '#2b2430',  # monture, reflet du verre, yeux
  'B': '#593823',                                  # barbe
  'J': '#3d5a45', 'j': '#293d2f', 'k': '#52755b',  # veste kaki
  'N': '#222c42', 'n': '#171e2e',                  # sweat marine
  'W': '#f2f2f2', 'A': '#c7d0d9',                  # t-shirt, pendentif
}
T = 48
g = [['.'] * T for _ in range(T)]

def px(x, y, c):
  if 0 <= x < T and 0 <= y < T:
    g[y][x] = c

def ligne(y, x0, x1, c):  # segment horizontal inclus
  for x in range(x0, x1 + 1):
    px(x, y, c)

def forme(y0, rangs, c):  # rangs = [(x0, x1), ...] une paire par ligne à partir de y0
  for i, (a, b) in enumerate(rangs):
    ligne(y0 + i, a, b, c)

# --- Buste : veste kaki ouverte (épaules), sweat marine, capuche, t-shirt col V ---
for y in range(36, 48):
  e = min(11, (y - 36) * 2 + 4)            # les épaules s'élargissent
  ligne(y, 13 - e, 34 + e, 'J')
for y in range(36, 48):                       # ombre côté droit de la veste
  e = min(11, (y - 36) * 2 + 4)
  ligne(y, 34 + e - 3, 34 + e, 'j')
for y in range(38, 48):                       # reflet côté gauche
  e = min(11, (y - 36) * 2 + 4)
  ligne(y, 13 - e + 1, 13 - e + 2, 'k')
for y in range(36, 48):                       # sweat marine au centre (veste ouverte)
  w = 7 + (y - 36) // 3
  ligne(y, 24 - w, 23 + w, 'N')
  px(24 - w, y, 'k'); px(23 + w, y, 'j')    # bords de la veste
forme(34, [(15, 32), (14, 33), (14, 33)], 'N')  # capuche autour du cou
forme(34, [(15, 16), (14, 15), (14, 15)], 'n')
forme(34, [(31, 32), (32, 33), (32, 33)], 'n')
for y in range(37, 48):                       # cordons de capuche
  if y < 43:
    px(19, y, 'A'); px(28, y, 'A')
for i, y in enumerate(range(35, 43)):         # t-shirt blanc en V
  ligne(y, 20 + i // 2, 27 - i // 2, 'W')
px(23, 42, 'A'); px(24, 42, 'A'); px(23, 43, 'A'); px(24, 43, 'A')  # pendentif
for y in range(36, 48):                       # pli du sweat
  px(23, y, 'n') if y > 44 else None

# --- Cou ---
forme(31, [(19, 28), (19, 28), (20, 27), (20, 27)], 's')

# --- Tête : visage ---
visage = [(15, 32)] * 14 + [(16, 31), (16, 31), (17, 30), (18, 29), (19, 28)]
forme(14, visage, 'S')
for y in range(14, 33):                       # ombre côté droit du visage
  for x in range(31, 33):
    if g[y][x] == 'S': px(x, y, 's')
forme(19, [(13, 14), (13, 14), (13, 14), (14, 14)], 'S')  # oreilles
forme(19, [(33, 34), (33, 34), (33, 34), (33, 33)], 's')
px(13, 20, 's'); px(34, 20, 'D')

# --- Barbe courte + moustache ---
barbe = [(15, 15), (15, 16), (15, 17), (16, 18), (16, 31), (17, 30), (18, 29), (19, 28)]
for i, (a, b) in enumerate(barbe):
  y = 25 + i
  ligne(y, a, b, 'B')
  if i < 4:  # côté droit symétrique sur les joues
    ligne(y, 47 - b, 47 - a, 'B')
ligne(27, 20, 27, 'B')                        # moustache
ligne(26, 21, 26, 'B')
ligne(29, 21, 26, 'S'); ligne(29, 22, 25, 's')  # bouche : lèvre + ombre
ligne(30, 22, 25, 'B')

# --- Nez ---
px(23, 24, 's'); px(24, 25, 's'); px(23, 25, 's')

# --- Lunettes épaisses noires + yeux ---
for x0 in (14, 25):
  forme(19, [(x0, x0 + 8)] * 5, 'G')
  forme(20, [(x0 + 1, x0 + 7)] * 3, 'S')
  px(x0 + 2, 20, 'L'); px(x0 + 3, 20, 'L'); px(x0 + 2, 21, 'L')  # reflet
  ligne(21, x0 + 4, x0 + 5, 'E'); ligne(22, x0 + 4, x0 + 5, 'E')  # œil
  px(x0 + 4, 21, 'W')                                             # lueur
ligne(20, 23, 24, 'G')                        # pont
ligne(19, 13, 13, 'G'); ligne(19, 34, 34, 'G')  # branches

# --- Cheveux : volume en pics vers le haut ---
crane = [(16, 31), (14, 33), (13, 34), (13, 34), (13, 34), (13, 34), (13, 15), (13, 14)]
forme(10, crane, 'H')
forme(10, [(32, 34)] * 8, 'D')
ligne(16, 32, 34, 'D'); ligne(17, 33, 34, 'D')
pics = [  # (x de la pointe, y de la pointe, largeur à la base)
  (14, 5, 4), (18, 2, 5), (22, 1, 5), (26, 0, 5), (30, 2, 5), (34, 5, 4), (20, 4, 3), (28, 3, 3),
]
for xp, yp, l in pics:
  for y in range(yp, 11):
    d = (y - yp) * l // (11 - yp)
    ligne(y, xp - d, xp + d // 2, 'H')
for xp, yp, l in pics:                        # reflets clairs sur la gauche des pics
  for y in range(yp + 1, 10):
    px(xp - (y - yp) * l // (11 - yp) + 1, y, 'h')
for xp, yp, l in pics[:6]:                     # ombres à droite
  for y in range(yp + 2, 11):
    px(xp + (y - yp) * l // (11 - yp) // 2, y, 'D')
ligne(14, 16, 20, 'H'); ligne(15, 16, 17, 'H')  # mèche sur le front
ligne(14, 27, 31, 'H'); ligne(15, 30, 31, 'D')

# --- Contour automatique : tout pixel vide qui touche la silhouette ---
plein = [[c != '.' for c in r] for r in g]
for y in range(T):
  for x in range(T):
    if not plein[y][x] and any(
        0 <= x + dx < T and 0 <= y + dy < T and plein[y + dy][x + dx]
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
      g[y][x] = 'o'

img = Image.new('RGBA', (T, T), (0, 0, 0, 0))
for y, r in enumerate(g):
  for x, c in enumerate(r):
    if c != '.':
      img.putpixel((x, y), tuple(int(COUL[c][i:i + 2], 16) for i in (1, 3, 5)) + (255,))
img.save(sys.argv[1])
if len(sys.argv) > 2:
  fond = Image.new('RGBA', (T, T), (42, 64, 87, 255))
  fond.alpha_composite(img)
  fond.resize((T * 6, T * 6), Image.NEAREST).save(sys.argv[2])

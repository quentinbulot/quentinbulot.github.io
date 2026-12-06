# Manette tactile pixel art (croix + bouton A), même style que les touches (gen-ui-touches.py).
# croix.png = 5 images 31×31 côte à côte : 0 neutre, 1 haut, 2 bas, 3 gauche, 4 droite (branche enfoncée)
# bouton-a.png = 2 images 19×19 : 0 relevé, 1 enfoncé
# Usage : python gen-manette.py <dossier_sortie>   (→ public/assets/ui/)
from PIL import Image
import sys, os
OUT = sys.argv[1]
C = {
  'o': (26, 24, 38, 255),     # contour #1a1826
  'F': (242, 242, 242, 255),  # face #f2f2f2
  'f': (199, 208, 217, 255),  # relief #c7d0d9
  'L': (34, 44, 66, 255),     # dessin marine #222c42
}
T = 31          # taille de la croix
B = 11          # largeur d'une branche
M = (T - B) // 2  # début de la branche (10)
FLECHES = {  # petites flèches 5×3 / 3×5 au bout de chaque branche
  'haut':   (["..#..", ".###.", "#####"], (M + 3, 3)),
  'bas':    (["#####", ".###.", "..#.."], (M + 3, T - 7)),
  'gauche': (["..#", ".##", "###", ".##", "..#"], (3, M + 2)),
  'droite': (["#..", "##.", "###", "##.", "#.."], (T - 6, M + 2)),
}
def dans_croix(x, y):
  return (M <= x < M + B) or (M <= y < M + B)

def branche_de(x, y):
  if M <= x < M + B and y < M: return 'haut'
  if M <= x < M + B and y >= M + B: return 'bas'
  if M <= y < M + B and x < M: return 'gauche'
  if M <= y < M + B and x >= M + B: return 'droite'
  return None

def croix(appui):
  im = Image.new('RGBA', (T, T), (0, 0, 0, 0))
  p = im.load()
  for y in range(T):
    for x in range(T):
      if not dans_croix(x, y): continue
      voisins = [dans_croix(x + dx, y + dy) if 0 <= x + dx < T and 0 <= y + dy < T else False
                 for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))]
      bord = not all(voisins)
      enfonce = appui and branche_de(x, y) == appui
      if bord:
        p[x, y] = C['o']
      elif enfonce:
        p[x, y] = C['f']               # branche enfoncée : plus sombre, sans relief
      else:
        bas_du_bloc = not dans_croix(x, y + 3) or (y + 3 >= T)
        p[x, y] = C['f'] if bas_du_bloc else C['F']  # relief sous chaque branche
  # creux au centre
  c = T // 2
  for dx, dy in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)):
    p[c + dx, c + dy] = C['f']
  for nom, (motif, (ox, oy)) in FLECHES.items():
    d = 1 if nom == appui else 0       # flèche qui descend d'1 px quand on appuie
    for j, ligne in enumerate(motif):
      for i, ch in enumerate(ligne):
        if ch == '#': p[ox + i, oy + j + d] = C['L']
  return im

A = ["..#..", ".#.#.", "#...#", "#####", "#...#", "#...#"]  # lettre A 5×6
R = 19
def bouton(appui):
  im = Image.new('RGBA', (R, R), (0, 0, 0, 0))
  p = im.load()
  cx = cy = (R - 1) / 2
  for y in range(R):
    for x in range(R):
      d = ((x - cx) ** 2 + (y - cy) ** 2) ** 0.5
      if d > 9.3: continue
      if d > 8.3: p[x, y] = C['o']
      elif appui: p[x, y] = C['f']
      else: p[x, y] = C['f'] if y - cy > 0 and ((x - cx) ** 2 + (y - cy + 2) ** 2) ** 0.5 > 8.3 else C['F']
  dy = 1 if appui else 0
  for j, ligne in enumerate(A):
    for i, ch in enumerate(ligne):
      if ch == '#': p[7 + i, 6 + j + dy] = C['L']
  return im

os.makedirs(OUT, exist_ok=True)
planche = Image.new('RGBA', (T * 5, T), (0, 0, 0, 0))
for k, a in enumerate([None, 'haut', 'bas', 'gauche', 'droite']):
  planche.paste(croix(a), (k * T, 0))
planche.save(os.path.join(OUT, 'croix.png'))
pa = Image.new('RGBA', (R * 2, R), (0, 0, 0, 0))
pa.paste(bouton(False), (0, 0)); pa.paste(bouton(True), (R, 0))
pa.save(os.path.join(OUT, 'bouton-a.png'))
print('croix.png', planche.size, 'bouton-a.png', pa.size)

# Bouton son pixel art, même style que les touches (gen-ui-touches.py).
# 2 images côte à côte (14×14 chacune) : 0 = son coupé (haut-parleur barré), 1 = son actif (ondes).
# Usage : python gen-bouton-son.py <dossier_sortie>   (→ public/assets/ui/)
from PIL import Image
import sys, os
OUT = sys.argv[1]
C = {
  'o': (26, 24, 38, 255),     # contour #1a1826
  'F': (242, 242, 242, 255),  # face #f2f2f2
  'f': (199, 208, 217, 255),  # bas de la touche (relief) #c7d0d9
  'L': (34, 44, 66, 255),     # dessin marine #222c42
  'R': (228, 59, 68, 255),    # croix rouge Endesga #e43b44
}
# Dessins 9×7 au centre de la touche
COUPE = [
  "...#.....",
  "..##.....",
  "####.#.#.",
  "####..#..",
  "####.#.#.",
  "..##.....",
  "...#.....",
]
ACTIF = [  # 2 ondes : une petite, une grande
  "...#.....",
  "..##...#.",
  "####.#..#",
  "####.#..#",
  "####.#..#",
  "..##...#.",
  "...#.....",
]
def touche(dessin, croix):
  im = Image.new('RGBA', (14, 14), (0, 0, 0, 0))
  p = im.load()
  for x in range(14):
    for y in range(14):
      bord = x in (0, 13) or y in (0, 13)
      coin = (x in (0, 13)) and (y in (0, 13))
      if coin: continue                      # coins arrondis
      p[x, y] = C['o'] if bord else (C['f'] if y >= 11 else C['F'])
  for y, ligne in enumerate(dessin):
    for x, c in enumerate(ligne):
      if c == '#':
        rouge = croix and x >= 4             # la croix du « coupé » en rouge
        p[2 + x, 2 + y] = C['R'] if rouge else C['L']
  return im
planche = Image.new('RGBA', (28, 14), (0, 0, 0, 0))
planche.paste(touche(COUPE, True), (0, 0))
planche.paste(touche(ACTIF, False), (14, 0))
os.makedirs(OUT, exist_ok=True)
planche.save(os.path.join(OUT, 'bouton-son.png'))
print('bouton-son.png 28×14')

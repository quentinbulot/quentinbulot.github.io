# Touches de clavier pixel art + cadre des indices (palette du perso / Endesga).
# Chaque touche = 2 images côte à côte : 0 relevée, 1 enfoncée (pour l'animation « appuie »).
# Hauteur 12 px. Lettres dessinées à la main (5×5 pour une lettre seule, 3×5 pour ESPACE).
# Usage : python gen-ui-touches.py <dossier_sortie>   (→ public/assets/ui/)
from PIL import Image
import sys, os
OUT = sys.argv[1]
C = {
  'o': (26, 24, 38, 255),     # contour #1a1826
  'F': (242, 242, 242, 255),  # face #f2f2f2
  'f': (199, 208, 217, 255),  # côté / ombre #c7d0d9
  'L': (34, 44, 66, 255),     # lettre #222c42 (marine du sweat)
  'B': (24, 20, 37, 255),     # fond du cadre #181425
}
G5 = {  # lettres 5×5
  'E': ["#####", "#....", "####.", "#....", "#####"],
  'A': [".###.", "#...#", "#####", "#...#", "#...#"],  # bouton A de la manette tactile
  'Z': ["#####", "...#.", "..#..", ".#...", "#####"],
  'Q': [".###.", "#...#", "#...#", "#..#.", ".##.#"],
  'S': [".####", "#....", ".###.", "....#", "####."],
  'D': ["####.", "#...#", "#...#", "#...#", "####."],
  'haut':   ["..#..", ".###.", "#.#.#", "..#..", "..#.."],
  'bas':    ["..#..", "..#..", "#.#.#", ".###.", "..#.."],
  'gauche': ["..#..", ".#...", "#####", ".#...", "..#.."],
  'droite': ["..#..", "...#.", "#####", "...#.", "..#.."],
}
G3 = {  # petites lettres 3×5 pour ESPACE
  'E': ["###", "#..", "##.", "#..", "###"],
  'S': [".##", "#..", ".#.", "..#", "##."],
  'P': ["##.", "#.#", "##.", "#..", "#.."],
  'A': [".#.", "#.#", "###", "#.#", "#.#"],
  'C': [".##", "#..", "#..", "#..", ".##"],
}

def glyphe(nom):
  if nom == 'espace':  # mot entier, 1 px entre les lettres
    lignes = ['' for _ in range(5)]
    for i, l in enumerate('ESPACE'):
      for r in range(5):
        lignes[r] += ('.' if i else '') + G3[l][r]
    return lignes
  return G5[nom]

def touche(nom):
  g = glyphe(nom)
  w = max(11, len(g[0]) + 6)
  img = Image.new('RGBA', (w * 2, 12), (0, 0, 0, 0))
  for frame, dy in ((0, 0), (1, 1)):  # enfoncée = tout le dessus descend d'1 px
    ox = frame * w
    haut = dy               # 1re ligne du contour
    face_fin = 8            # dernière ligne de face (fixe : le bas ne bouge pas)
    for x in range(w):
      for y in range(haut, 12):
        coin = (x in (0, w - 1)) and (y in (haut, 11))
        if coin:
          continue  # coins arrondis
        if y == haut or y == 11 or x in (0, w - 1):
          c = 'o'
        elif y <= face_fin:
          c = 'F'
        else:
          c = 'f'
        img.putpixel((ox + x, y), C[c])
    # lettre centrée sur la face
    lx = ox + (w - len(g[0])) // 2
    ly = haut + 2
    for r, ligne in enumerate(g):
      for cx, ch in enumerate(ligne):
        if ch == '#':
          img.putpixel((lx + cx, ly + r), C['L'])
  img.save(os.path.join(OUT, f'touche-{nom}.png'))
  return img

def cadre():
  # 9-slice 7×7 : coins coupés, contour foncé, liseré clair, fond sombre
  m = ["..ooo..",
       ".oFFFo.",
       "oFBBBFo",
       "oFBBBFo",
       "oFBBBFo",
       ".oFFFo.",
       "..ooo.."]
  img = Image.new('RGBA', (7, 7), (0, 0, 0, 0))
  for y, l in enumerate(m):
    for x, ch in enumerate(l):
      if ch != '.':
        img.putpixel((x, y), C[ch])
  img.save(os.path.join(OUT, 'cadre-indice.png'))

def cadre_dialogue():
  # 9-slice 11×11 (tranche de 5), palette de quentin : contour foncé, bordure blanche 2 px,
  # liseré intérieur foncé, filet blanc fin, fond bleu nuit #18233d
  m = ["...ooooo...",
       "..oWWWWWo..",
       ".oWWWWWWWo.",
       "oWWFFFFFWWo",
       "oWWFWWWFWWo",
       "oWWFWFWFWWo",
       "oWWFWWWFWWo",
       "oWWFFFFFWWo",
       ".oWWWWWWWo.",
       "..oWWWWWo..",
       "...ooooo..."]
  img = Image.new('RGBA', (11, 11), (0, 0, 0, 0))
  for y, l in enumerate(m):
    for x, ch in enumerate(l):
      if ch != '.':
        img.putpixel((x, y), C2[ch])
  img.save(os.path.join(OUT, 'cadre-dialogue.png'))

C2 = {'o': (20, 16, 23, 255), 'W': (245, 247, 250, 255), 'F': (24, 35, 61, 255)}  # #141017 #f5f7fa #18233d

noms = ['E', 'A', 'espace', 'Z', 'Q', 'S', 'D', 'haut', 'bas', 'gauche', 'droite']
imgs = [touche(n) for n in noms]
cadre()
cadre_dialogue()
# Aperçu ×6 (pas utilisé par le jeu)
if len(sys.argv) > 2:
  W = sum(i.width + 4 for i in imgs) + 4
  ap = Image.new('RGBA', (W, 20), C['B'])
  x = 4
  for i in imgs:
    ap.paste(i, (x, 4), i); x += i.width + 4
  ap.resize((W * 6, 120), Image.NEAREST).save(sys.argv[2])

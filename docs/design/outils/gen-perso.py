# Avatar de Quentin : planche 48x96, cases 16x24.
# Lignes = directions : 0 bas (face), 1 haut (dos), 2 gauche, 3 droite (miroir de gauche).
# Colonnes = images : 0 immobile, 1 pas A, 2 pas B.  → numéro d'image Phaser = ligne*3 + colonne.
# Couleurs = cahier des charges de quentin (6 déc). 1 caractère = 1 pixel, '.' = transparent.
# Usage : python gen-perso.py <dossier_sortie>
from PIL import Image
import sys, os
OUT = sys.argv[1]
COUL = {
  'o': '#1a1826',                                  # contour
  'H': '#6b442a', 'h': '#8c5d3c', 'D': '#452918',  # cheveux (base, reflet, ombre)
  'S': '#f0c09d', 's': '#d49b76',                  # peau
  'G': '#1e1718', 'L': '#d9e6f2', 'E': '#2b2430',  # monture, reflet du verre, yeux
  'B': '#593823',                                  # barbe
  'J': '#3d5a45', 'j': '#293d2f', 'k': '#52755b',  # veste kaki
  'N': '#222c42', 'n': '#171e2e',                  # sweat marine
  'W': '#f2f2f2', 'A': '#c7d0d9',                  # t-shirt, pendentif
  'P': '#3b5978', 'p': '#2a4057',                  # jean
  'K': '#e8eaed', 'Q': '#4a5568',                  # baskets
}
CHEVEUX = [
  "......o.o..o....",
  ".....oho.ohoo...",
  "...oohHhohHhHo..",
  "..oHhHHhHHhHDo..",
  "..oHHhHHHhHHDo..",
  "..oDHHDHHHDHDo..",
]
TETE_FACE = CHEVEUX + [
  "..oDSSSSSSSSDo..",
  "..oGGGGGGGGGGo..",
  "..oGLEGSSGELGo..",
  "..oGGGGSSGGGGo..",
  "..osSSSsSSSSso..",
  "...oBSSBBSSBo...",
  "....oBBBBBBo....",
]
TETE_DOS = CHEVEUX + [
  "..oDHHHHHHHHDo..",
  "..oDHhHHHhHHDo..",
  "..oGHHHHHHHHGo..",
  "..osDHHHHHHDso..",
  "...oDDDDDDDDo...",
  "...oSSSSSSSSo...",
  "....oNNNNNNo....",
]
BUSTE_FACE = [
  "..ooJkNWWNkJoo..",
  ".oJJkNNWANNkJJo.",
  ".oJjkNNnNNNkjJo.",
  ".oJjkNNnNNNkjJo.",
  ".oSjJNNnNNNJjSo.",
  ".ooojJnnnnJjooo.",
]
BUSTE_DOS = [
  "..ooJNNNNNNJoo..",
  ".oJJJnNNNNnJJJo.",
  ".oJjJJnnnnJJjJo.",
  ".oJjJJJJJJJJjJo.",
  ".oSjJJJkkJJJjSo.",
  ".ooojJJJJJJjooo.",
]
JAMBES_FACE = [
  [ "...oPPPPPPPPo...",   # immobile
    "...oPPPpPPPPo...",
    "...oPPPooPPPo...",
    "...oKKQooQKKo...",
    "....ooo..ooo....", ],
  [ "...oPPPPPPPPo...",   # pas A : jambe gauche levée
    "...oPPPpPPPPo...",
    "...oKKQooPPPo...",
    "....ooo.oQKKo...",
    ".........ooo....", ],
  [ "...oPPPPPPPPo...",   # pas B : jambe droite levée
    "...oPPPpPPPPo...",
    "...oPPPooQKKo...",
    "...oKKQo.ooo....",
    "....ooo.........", ],
]
TETE_GAUCHE = [
  "......o.o.o.....",
  ".....ohohoHo....",
  "....ohHhHhHHo...",
  "...oHHhHHHhHHo..",
  "..oHhHHhHHHHHo..",
  "..oHDHHDHHHHDo..",
  "..oSSSSSSDHHDo..",
  "..oGGGGGGGDHHo..",
  "..oLEGSSsSDHHo..",
  "..oGGGSSsSSDo...",
  ".osSSSSSSSso....",
  "..oBBSSSSBo.....",
  "...oBBBBBo......",
]
def buste_gauche(main):  # main : colonne de la main (bras qui se balance)
  b = [
    "....oNWJJJJo....",
    "...oNAJJJJJJo...",
    "...oNNJkjJJJo...",
    "...oNNJkjJJJo...",
    "...oNNJJJJJJo...",
    "...oooJJJJJoo...",
  ]
  l = list(b[4]); l[main] = 'S'; b[4] = ''.join(l)
  return b
JAMBES_GAUCHE = [
  [ "....oPPPPPPo....",
    "....oPPPPPPo....",
    "....oPPppPPo....",
    "...oKKQoKKQo....",
    "...ooooooooo....", ],
  [ "....oPPPPPPo....",
    "...oPPPoopppo...",
    "..oPPPo..opppo..",
    "..oKKQo..oKKQo..",
    "..ooooo..ooooo..", ],
  [ "....oPPPPPPo....",
    "...opppooPPPo...",
    "..opppo..oPPPo..",
    "..oKKQo..oKKQo..",
    "..ooooo..ooooo..", ],
]

def dessine(grille):
  assert len(grille) == 24, len(grille)
  im = Image.new("RGBA", (16, 24), (0, 0, 0, 0)); px = im.load()
  for y, ligne in enumerate(grille):
    assert len(ligne) == 16, (y, ligne)
    for x, c in enumerate(ligne):
      if c != '.':
        v = COUL[c]; px[x, y] = tuple(int(v[i:i+2], 16) for i in (1, 3, 5)) + (255,)
  return im

planche = Image.new("RGBA", (48, 96), (0, 0, 0, 0))
for c in range(3):
  face = dessine(TETE_FACE + BUSTE_FACE + JAMBES_FACE[c])
  dos = dessine(TETE_DOS + BUSTE_DOS + JAMBES_FACE[c])
  gauche = dessine(TETE_GAUCHE + buste_gauche([7, 5, 9][c]) + JAMBES_GAUCHE[c])
  droite = gauche.transpose(Image.FLIP_LEFT_RIGHT)
  for l, im in enumerate([face, dos, gauche, droite]):
    planche.paste(im, (c * 16, l * 24))
os.makedirs(OUT, exist_ok=True)
planche.save(f"{OUT}/perso.png")
fond = Image.new("RGBA", (56, 104), (228, 166, 114, 255)); fond.alpha_composite(planche, (4, 4))
fond.resize((56 * 6, 104 * 6), Image.NEAREST).save(f"{OUT}/apercu-perso-x6.png")

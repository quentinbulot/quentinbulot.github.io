# ESSAI — 2e tenue de l'avatar (chemise jaune ouverte, t-shirt blanc, short baggy noir).
# Même format que gen-perso.py : cases 16x24, planche 48x96 (lignes bas/haut/gauche/droite
# × colonnes immobile/pas A/pas B) → interchangeable avec perso.png sans toucher Chambre.js.
# Tête = même palette que la tenue kaki (même personnage), SANS lunettes (photo du 6 déc).
# Usage : python gen-perso-jaune.py <dossier_sortie>
from PIL import Image
import sys, os
OUT = sys.argv[1]
COUL = {
  'o': '#1a1826',                                  # contour (identique tenue kaki)
  'H': '#6b442a', 'h': '#8c5d3c', 'D': '#452918',  # cheveux
  'S': '#f0c09d', 's': '#d49b76',                  # peau
  'E': '#2b2430', 'B': '#593823',                  # yeux, barbe
  'Y': '#ffd51a', 'X': '#fff066', 'y': '#d99b0b',  # chemise jaune (base, reflet, ombre)
  'W': '#f5f6fa', 'w': '#cdd2e0',                  # t-shirt + chaussettes
  'C': '#9aa4b5', 'A': '#e6ecf5',                  # chaîne, pendentif
  'R': '#24262e', 'T': '#383b47', 'r': '#14151a',  # short noir (base, pli clair, ombre)
  'K': '#f5f6fa', 'Z': '#f5c418',                  # baskets blanches, virgule jaune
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
  "..oSDDDSSDDDSo..",   # sourcils (à la place du haut de la monture)
  "..oSWESSSSEWSo..",   # yeux = blanc + pupille, mêmes pixels que la version à lunettes
  "..oSSSSSSSSSSo..",
  "..osSSSsSSSSso..",
  "...oBSSBBSSBo...",   # moustache + barbe courte
  "....oBBBBBBo....",
]
TETE_DOS = CHEVEUX + [
  "..oDHHHHHHHHDo..",
  "..oDHhHHHhHHDo..",
  "..oHHHHHHHHHHo..",
  "..osDHHHHHHDso..",
  "...oDDDDDDDDo...",
  "...oSSSSSSSSo...",
  "....oYYYYYYo....",   # col jaune
]
BUSTE_FACE = [
  "..ooYXWCCWXYoo..",   # col ouvert + chaîne
  ".oYYYXWAAWXYYYo.",   # pendentif
  ".oYyYXWWWWXYyYo.",
  ".oSyYYWWWwYYySo.",   # avant-bras (manches courtes)
  ".oSoYYWWWwYYoSo.",
  ".oooYyWWWwyYooo.",
]
BUSTE_DOS = [
  "..ooYYYYYYYYoo..",
  ".oYYYyYYYYyYYYo.",
  ".oYyYYYYYYYYyYo.",
  ".oSyYYYYYYYYySo.",
  ".oSoYYYYYYYYoSo.",
  ".oooyyyyyyyyooo.",
]
SHORT_FACE = [
  "..oRRRTRRTRRRo..",
  "..orRRRooRRRro..",
]
JAMBES_FACE = [
  SHORT_FACE + [ "...oWWWooWWWo...",
                 "...oZKKooKKZo...",
                 "....ooo..ooo....", ],
  SHORT_FACE + [ "...oZKKooWWWo...",
                 "....ooo.oKKZo...",
                 ".........ooo....", ],
  SHORT_FACE + [ "...oWWWooKKZo...",
                 "...oZKKo.ooo....",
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
  "..oDDDSSSSDHHo..",
  "..oWESSSsSDHHo..",
  "..oSSSSSsSSDo...",
  ".osSSSSSSSso....",
  "..oBBSSSSBo.....",
  "...oBBBBBo......",
]
def buste_gauche(main):
  b = [
    "....oYWYYYYo....",
    "...oYAYYXyYYo...",
    "...oYWYYXyYYo...",
    "...oYWYYyYYYo...",
    "...oYWYYYYYYo...",
    "...oooyyyyyoo...",
  ]
  l = list(b[4]); l[main] = 'S'; b[4] = ''.join(l)
  return b
JAMBES_GAUCHE = [
  [ "...oRRRRRRRo....",
    "...orRRTRRRo....",
    "....oWWoWWo.....",
    "...oKZKoKZKo....",
    "...ooooooooo....", ],
  [ "...oRRRRRRRo....",
    "..oRRRRoorrrro..",
    "...oWWo..oWWo...",
    "..oKZKo..oKZKo..",
    "..ooooo..ooooo..", ],
  [ "...oRRRRRRRo....",
    "..orrrrooRRRRo..",
    "...oWWo..oWWo...",
    "..oKZKo..oKZKo..",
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
planche.save(f"{OUT}/perso-jaune.png")
fond = Image.new("RGBA", (56, 104), (228, 166, 114, 255)); fond.alpha_composite(planche, (4, 4))
fond.resize((56 * 6, 104 * 6), Image.NEAREST).save(f"{OUT}/apercu-tenue-jaune-x6.png")

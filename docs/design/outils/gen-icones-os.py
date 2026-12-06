# Icônes du bureau de l'OS (16×16, pixel art), dessinées en grilles ASCII.
# Sortie : une planche 96×16 (6 icônes côte à côte) dans l'ordre de ICONES.
# Usage : python gen-icones-os.py <sortie.png>
import sys
from PIL import Image

# Palette : contour/blancs du jeu + couleurs Endesga 32
P = {
    'K': (26, 24, 38),     # contour #1a1826
    'W': (245, 247, 250),  # blanc #f5f7fa
    'G': (192, 203, 220),  # gris clair #c0cbdc
    'Y': (254, 231, 97),   # jaune #fee761
    'O': (254, 174, 52),   # orange #feae34
    'D': (247, 118, 34),   # orange foncé #f77622
    'R': (228, 59, 68),    # rouge #e43b44
    'T': (0, 153, 219),    # turquoise #0099db
    'N': (34, 44, 66),     # marine #222c42
    'V': (99, 199, 77),    # vert #63c74d
    'S': (240, 192, 157),  # peau #f0c09d
    'H': (107, 68, 42),    # cheveux #6b442a
}

ICONES = {
    'messagerie': """
................
..........KKKK..
.........KRRRRK.
KKKKKKKKKKRWRRK.
KWGWWWWWWKRWRRK.
KWWGWWWWWKRRRRK.
KWWWGWWWWWKKKKK.
KWWWWGWWWGWWWWK.
KWWWWWGWGWWWWWK.
KWWWWWWGWWWWWWK.
KWWWWWWWWWWWWWK.
KWWWWWWWWWWWWWK.
KGGGGGGGGGGGGGK.
KKKKKKKKKKKKKKK.
................
................""",
    'projets': """
................
................
.KKKKK..........
KOOOOOKKKKKKKKK.
KOOOOOOOOOOOOOK.
KKKKKKKKKKKKKKK.
KYWYYYYYYYYYYYK.
KYYYYYYYYYYYYYK.
KYYYYYYYYYYYYYK.
KYYYYYYYYYYYYYK.
KYYYYYYYYYYYYYK.
KYYYYYYYYYYYYYK.
KOOOOOOOOOOOOOK.
KKKKKKKKKKKKKKK.
................
................""",
    'moi': """
................
................
................
KKKKKKKKKKKKKKK.
KTTTTTTTTTTTTTK.
KWWWWWWWWWWWWWK.
KWHHHHWWWWWWWWK.
KWHSSHWGGGGGGWK.
KWSSSSWWWWWWWWK.
KWSSSSWGGGGWWWK.
KWNNNNWWWWWWWWK.
KWNNNNWGGGGGWWK.
KWWWWWWWWWWWWWK.
KKKKKKKKKKKKKKK.
................
................""",
    'cv': """
................
..KKKKKKKKK.....
..KWWWWWWWKK....
..KWWWWWWWKGK...
..KWGGGGWWKKKK..
..KWWWWWWWWWWK..
..KWGGGGGGGGWK..
..KWWWWWWWWWWK..
..KWGGGGGGGWWK..
.KKKKKKKKKKKKKK.
.KRRRRRRRRRRRRK.
.KRRRRRRRRRRRRK.
.KKKKKKKKKKKKKK.
..KWWWWWWWWWWK..
..KKKKKKKKKKKK..
................""",
    'competences': """
................
.KKKKKKKKKKKKKK.
.KWWWWWWWWWWWWK.
.KWWWWWWWWKKKWK.
.KWWWWWWWWKVKWK.
.KWWWWWKKKKVKWK.
.KWWWWWKTKKVKWK.
.KWWKKKKTKKVKWK.
.KWWKOKKTKKVKWK.
.KWWKOKKTKKVKWK.
.KWWKOKKTKKVKWK.
.KWKKKKKKKKKKWK.
.KWWWWWWWWWWWWK.
.KKKKKKKKKKKKKK.
................
................""",
    'contact': """
................
................
................
.KKKKKKKKKKKKKK.
KWWWWWWWWWWWWWWK
KWWWWWWWWWWWWWWK
KWWNNWWNNWWNNWWK
KWWNNWWNNWWNNWWK
KWWWWWWWWWWWWWWK
KGGGGGGGGGGGGGGK
.KKKGKKKKKKKKKK.
...KGK..........
...KK...........
................
................
................""",
}

def dessine(grille):
    lignes = [l for l in grille.strip('\n').split('\n')]
    im = Image.new('RGBA', (16, 16), (0, 0, 0, 0))
    for y, l in enumerate(lignes):
        assert len(l) == 16, (y, l)
        for x, c in enumerate(l):
            if c != '.':
                im.putpixel((x, y), P[c] + (255,))
    return im

planche = Image.new('RGBA', (16 * len(ICONES), 16), (0, 0, 0, 0))
for i, g in enumerate(ICONES.values()):
    planche.paste(dessine(g), (i * 16, 0))
planche.save(sys.argv[1])
print('ordre :', ', '.join(ICONES))

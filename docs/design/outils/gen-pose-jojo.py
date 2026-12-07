# Pose « JoJo-dachi » : convertit la spritesheet fournie par quentin (4 images ~1032×1024, pixel art
# agrandi ×41 environ, avec flou et bruit d'IA) en vraie planche pixel art 4 × (32×24),
# à la taille et dans la palette EXACTE de perso.png (pour que le palette-swap des tenues marche).
# Usage : python gen-pose-jojo.py <spritesheet.png> <perso.png> <sortie.png> [apercu.png]
import sys
import numpy as np
from PIL import Image

SRC, PERSO, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
APERCU = sys.argv[4] if len(sys.argv) > 4 else None
CASE = 41.2        # taille d'un pixel « art » dans la source (mesurée sur l'image 0 = perso de face)
HAUT = 28          # y du haut de la grille dans la source (pointe des cheveux en y = 30)
L, H = 32, 24      # taille d'une image de sortie (le perso fait 16×24 : la pose écarte les bras)

src = np.asarray(Image.open(SRC).convert('RGB')).astype(np.int32)
FW = src.shape[1] // 4
perso = Image.open(PERSO).convert('RGBA')
palette = sorted({perso.getpixel((x, y))[:3] for x in range(perso.width) for y in range(perso.height) if perso.getpixel((x, y))[3] > 0})
pal = np.array(palette, dtype=np.int32)

def plus_proche(rgb):
    d = ((pal - rgb) ** 2).sum(axis=1)
    return tuple(pal[d.argmin()])

def variance(fr, ox):
    q = CASE / 4; tot = 0; n = 0
    for cy in np.arange(HAUT + CASE / 2, fr.shape[0] - q, CASE):
        for cx in np.arange(ox + CASE / 2, FW - q, CASE):
            blk = fr[int(cy - q):int(cy + q), int(cx - q):int(cx + q)]
            tot += blk.var(axis=(0, 1)).sum(); n += 1
    return tot / n

planche = Image.new('RGBA', (L * 4, H), (0, 0, 0, 0))
for f in range(4):
    fr = src[:, f * FW:(f + 1) * FW]
    # calage horizontal de la grille (sous-pixel) : là où les cases sont les plus « plates »
    ox = min(np.arange(0, CASE, 1.0), key=lambda o: variance(fr, o))
    ncol = int((FW - ox) // CASE)
    cases = {}
    for r in range(H):
        for c in range(ncol):
            y0 = HAUT + r * CASE; x0 = ox + c * CASE
            blk = fr[int(y0 + CASE * 0.25):int(y0 + CASE * 0.75), int(x0 + CASE * 0.25):int(x0 + CASE * 0.75)]
            if blk.size == 0: continue
            moy = blk.reshape(-1, 3)
            # vote : couleur de palette la plus fréquente dans le cœur de la case (le flou des bords est ignoré)
            votes = {}
            for px in moy[::3]:
                if px.min() > 236: k = 'fond'
                else: k = plus_proche(px)
                votes[k] = votes.get(k, 0) + 1
            cases[(r, c)] = max(votes, key=votes.get)
    # fond = le blanc relié au bord (le t-shirt et les baskets blancs, eux, sont entourés de contour)
    # Les cases « fond » non reliées au bord deviennent la couleur claire la plus proche.
    vu = set(); pile = [(r, c) for r in range(H) for c in (0, ncol - 1)] + [(0, c) for c in range(ncol)] + [(H - 1, c) for c in range(ncol)]
    while pile:
        r, c = pile.pop()
        if (r, c) in vu or not (0 <= r < H and 0 <= c < ncol): continue
        v = cases.get((r, c))
        if v != 'fond' and not (isinstance(v, tuple) and min(v) > 225): continue
        vu.add((r, c)); pile += [(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)]
    # colonne du centre du corps : on cale le milieu des pieds/du torse au centre de l'image de sortie
    cols = [c for (r, c), v in cases.items() if (r, c) not in vu and r >= 12]
    centre = (min(cols) + max(cols) + 1) / 2
    dx = int(round(L / 2 - centre))
    for (r, c), v in cases.items():
        if (r, c) in vu: continue
        if v == 'fond': v = (242, 242, 242)
        x = c + dx
        if 0 <= x < L: planche.putpixel((f * L + x, r), v + (255,))
# Image 0 = la pose de départ = le perso immobile de face : on reprend EXACTEMENT perso.png
# (aucun faux raccord au moment où l'émote démarre)
planche.paste((0, 0, 0, 0), (0, 0, L, H))
planche.paste(perso.crop((0, 0, 16, 24)), ((L - 16) // 2, 0))
planche.save(OUT)
if APERCU:
    fond = Image.new('RGBA', planche.size, (200, 200, 210, 255)); fond.alpha_composite(planche)
    ref = Image.new('RGBA', (16, 24), (200, 200, 210, 255)); ref.alpha_composite(perso.crop((0, 0, 16, 24)))
    tout = Image.new('RGBA', (planche.width + 20, 24), (90, 90, 100, 255)); tout.paste(ref, (0, 0)); tout.paste(fond, (20, 0))
    tout.resize((tout.width * 8, tout.height * 8), Image.NEAREST).save(APERCU)

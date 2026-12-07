"""Réduit les images d'ambiance de Gemini (~2300 px, ~10 px par pixel) en 224×176, la taille du jeu.

Usage (depuis le dossier portfolio) :
    python docs/design/outils/reduire-ambiances.py ..            # dossier où sont les chambre-*.jpg

1. Calage : Gemini étire un peu l'image. On cherche le cadre (x0, y0, x1, y1) qui, réduit
   en 224×176, colle le mieux aux contours de la chambre d'origine (apercu-chambre-v4-x4.png).
2. Réduction : chaque pixel du jeu = médiane du CENTRE de sa case (évite les bords flous du JPG).
3. Palette : 128 couleurs max, sans tramage → PNG de ~15 Ko.
Résultat dans src/assets/ambiances/ : le jeu les trouve tout seul (import.meta.glob).
On ignore la planche décoration-noel et les variantes _2 (référence visuelle seulement).
"""
import re
import sys
from pathlib import Path

import numpy as np
from PIL import Image

RACINE = Path(__file__).resolve().parents[3]
REF = RACINE / 'docs/design/essais/apercu-chambre-v4-x4.png'
SORTIE = RACINE / 'src/assets/ambiances'
NOM = re.compile(r'^chambre-(?:([a-z]+)-)?(\d+h_\d+h)(?:_(\d))?\.(jpe?g|png)$')
L, H, MARGE = 224, 176, 150


def contours(a):
    return np.abs(np.diff(a, axis=1))[:-1, :] + np.abs(np.diff(a, axis=0))[:, :-1]


ref = np.asarray(Image.open(REF).convert('L').resize((L, H), Image.NEAREST), float)
ga = contours(ref)[4:-4, 4:-4]


def score(im, cadre):
    s = np.asarray(im.resize((L, H), Image.BOX, box=cadre).convert('L'), float)
    gb = contours(s)[4:-4, 4:-4]
    return (ga * gb).sum() / np.sqrt((ga ** 2).sum() * (gb ** 2).sum())


def caler(im, w, h):
    """Recherche du meilleur cadre, du pas de 32 px au pas de 1 px."""
    meilleur = (score(im, (MARGE, MARGE, w + MARGE, h + MARGE)), (MARGE, MARGE, w + MARGE, h + MARGE))
    pas = 32
    while pas >= 1:
        mieux = True
        while mieux:
            mieux = False
            for i in range(4):
                for d in (-pas, pas):
                    c = list(meilleur[1])
                    c[i] += d
                    if c[2] - c[0] < w * 0.85 or c[3] - c[1] < h * 0.85:
                        continue
                    sc = score(im, tuple(c))
                    if sc > meilleur[0] + 1e-5:
                        meilleur, mieux = (sc, tuple(c)), True
        pas //= 2
    return meilleur


def reduire(fichier):
    source = Image.open(fichier).convert('RGB')
    w, h = source.size
    im = Image.new('RGB', (w + 2 * MARGE, h + 2 * MARGE), (24, 20, 37))  # marge : le cadre peut déborder
    im.paste(source, (MARGE, MARGE))
    qualite, (x0, y0, x1, y1) = caler(im, w, h)
    a = np.asarray(im).astype(np.int32)
    cw, ch = (x1 - x0) / L, (y1 - y0) / H
    out = np.zeros((H, L, 3), np.uint8)
    for j in range(H):
        for i in range(L):
            cx, cy = x0 + (i + 0.5) * cw, y0 + (j + 0.5) * ch
            case = a[int(cy - ch / 4):int(cy + ch / 4) + 1, int(cx - cw / 4):int(cx + cw / 4) + 1]
            out[j, i] = np.median(case.reshape(-1, 3), axis=0)
    return Image.fromarray(out).quantize(colors=128, method=Image.MEDIANCUT, dither=Image.NONE), qualite


if __name__ == '__main__':
    dossier = Path(sys.argv[1] if len(sys.argv) > 1 else '..')
    SORTIE.mkdir(parents=True, exist_ok=True)
    for f in sorted(dossier.iterdir()):
        m = NOM.match(f.name)
        if not m or (m.group(3) and m.group(3) != '1'):
            continue  # pas une chambre, ou variante _2
        image, qualite = reduire(f)
        nom = f.stem + '.png'
        image.save(SORTIE / nom, optimize=True)
        print(f'{f.name} → src/assets/ambiances/{nom} (calage {qualite:.2f})')

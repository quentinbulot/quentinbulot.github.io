# Tenues du dressing : convertit les images IA de quentin (dans D:\Quentin\projet-perso) en PNG
# transparents pixel art, au format EXACT de perso.png (tenue Classique).
#
# 1. Planches de marche (avatar-tenu-*.jpg, 3 colonnes × 4 lignes sur fond blanc) :
#    - fond = blanc relié aux bords (flood fill, tolérance JPEG) → les blancs DANS le perso restent ;
#    - réduction à 16×24 par image (le perso fait 24 px de haut, pieds en bas, centré comme Classique),
#      couleur = médiane du centre de chaque bloc, puis 24 couleurs max (pixels nets) ;
#    - sortie 48×96 : lignes bas / haut / gauche / droite, colonnes immobile / pas A / pas B.
# 2. Portraits de dialogue (avatar_dialogue_*.jpg, fond magenta #FF00FF, grille ~24,4 px) :
#    - recalage sur la grille de l'image (1 pixel avatar = 1 pixel jeu) ;
#    - chroma-key magenta relié aux bords + nettoyage de la frange rose autour des contours ;
#    - cadrage commun 72×72 : haut de la tête en haut, bord gauche du buste à gauche.
#
# Usage (depuis le dossier portfolio) :  python docs/design/outils/convertir-tenues.py ..
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

SOURCE = sys.argv[1] if len(sys.argv) > 1 else '..'
SORTIE = 'public/assets/sprites/perso/tenues'

# id de la tenue : (planche de marche ou None = perso.png d'origine, portrait)
TENUES = {
    'classique': (None, 'avatar_dialogue_portfolio.jpg'),
    'carreaux': ('avatar-tenu-jean-carreau.jpg', 'avatar_dialogue_jean_carreau_portfolio.jpg'),
    'jaune': ('avatar-tenu-chemise-jaunejpg.jpg', 'avatar_dialogue_chemise_jaune_portfolio.jpg'),
    'diable': ('avatar-tenu-diable.jpg', 'avatar_dialogue_diable_portfolio.jpg'),
    'noel': ('avatar-tenu-noel.jpg', 'avatar_dialogue_noel_portfolio.jpg'),
}
PORTRAIT = 72  # côté du portrait de sortie (px jeu)


# ---------- Planches de marche ----------
def detourer_blanc(a, seuil=40):
    blanc = (255 * 3 - a.sum(axis=2)) < seuil * 3
    lab, _ = ndimage.label(blanc)
    bords = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bords))
    fond |= (a.min(axis=2) > 200) & ndimage.binary_dilation(fond, iterations=3)  # frange JPEG
    return ~fond


def planche(src):
    a = np.array(Image.open(src).convert('RGB')).astype(int)
    H, W, _ = a.shape
    fig = detourer_blanc(a)
    cw, ch = W / 3, H / 4
    cellules = {}
    for r in range(4):
        for c in range(3):
            x0, y0, x1, y1 = int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)
            m = fig[y0:y1, x0:x1]
            lab, n = ndimage.label(m)
            tailles = ndimage.sum(m, lab, range(1, n + 1))
            g = int(np.argmax(tailles)) + 1
            garder = np.zeros_like(m)
            for k in range(1, n + 1):
                ys, _ = np.nonzero(lab == k)
                # morceau d'un voisin (pieds de la ligne du dessus, cheveux de celle du dessous)
                voisin = (ys.min() == 0 and r > 0) or (ys.max() == m.shape[0] - 1 and r < 3)
                if k == g or (tailles[k - 1] > 300 and not voisin):
                    garder |= lab == k
            ys, xs = np.nonzero(garder)
            cellules[(r, c)] = (x0, y0, garder, xs.min(), xs.max() + 1, ys.max() + 1, ys.min())
    # même échelle pour les 12 images : hauteur des persos entiers (lignes 1-3) → 24 px
    pas = float(np.median([v[5] - v[6] for (r, _), v in cellules.items() if r > 0])) / 24
    out = np.zeros((96, 48, 4), np.uint8)
    for r in range(4):
        cx = float(np.mean([(v[3] + v[4]) / 2 for (rr, _), v in cellules.items() if rr == r]))  # même x pour la ligne : pas de tremblement
        for c in range(3):
            x0, y0, m, _, _, bas, _ = cellules[(r, c)]
            for j in range(24):
                for i in range(16):
                    xa, xb = round(cx + (i - 8) * pas), round(cx + (i - 7) * pas)
                    ya, yb = round(bas - (24 - j) * pas), round(bas - (23 - j) * pas)
                    if xb <= 0 or yb <= 0 or xa >= m.shape[1] or ya >= m.shape[0]:
                        continue
                    xa, ya = max(xa, 0), max(ya, 0)
                    bloc = m[ya:yb, xa:xb]
                    if bloc.size == 0 or bloc.mean() < 0.45:
                        continue
                    q = max(1, int(pas * 0.25))
                    coul = a[y0 + ya + q:y0 + yb - q, x0 + xa + q:x0 + xb - q][m[ya + q:yb - q, xa + q:xb - q]]
                    if len(coul) == 0:
                        coul = a[y0 + ya:y0 + yb, x0 + xa:x0 + xb][bloc]
                    out[r * 24 + j, c * 16 + i] = (*np.median(coul, axis=0), 255)
    # pointes des cheveux : les petits carrés blancs de l'IA entre les pointes = fond
    for r in range(4):
        haut = out[r * 24:r * 24 + 3]
        haut[(haut[..., :3].min(axis=2) > 200)] = 0
    q = Image.fromarray(out[..., :3]).quantize(colors=24, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    res = np.dstack([np.array(q.convert('RGB')), out[..., 3]])
    res[res[..., 3] == 0] = 0
    return Image.fromarray(res, 'RGBA')


# ---------- Portraits ----------
def grille(a, ax):
    d = (np.abs(np.diff(a, axis=ax)).sum(axis=2) > 60).sum(axis=1 - ax)
    k = np.arange(len(d))
    p = max(np.arange(22, 27, 0.01), key=lambda p: abs((d * np.exp(2j * np.pi * k / p)).sum()))
    o = min(np.arange(0, p, 0.5), key=lambda o: sum(d[int(o + p / 2 + n * p)] for n in range(int((len(d) - o - p / 2) / p))))
    return p, o


def magenta(c):
    r, g, b = c[..., 0], c[..., 1], c[..., 2]
    return (r > g + 60) & (b > g + 60) & (b > 0.55 * r)


def portrait(src):
    a = np.array(Image.open(src).convert('RGB')).astype(int)
    px, ox = grille(a, 1)
    py, oy = grille(a, 0)
    nx, ny = int((a.shape[1] - ox) / px), int((a.shape[0] - oy) / py)
    out = np.zeros((ny, nx, 3), int)
    for j in range(ny):
        for i in range(nx):
            x0, y0 = ox + i * px, oy + j * py
            bloc = a[int(y0 + 0.3 * py):int(y0 + 0.7 * py), int(x0 + 0.3 * px):int(x0 + 0.7 * px)]
            out[j, i] = np.median(bloc.reshape(-1, 3), axis=0)
    lab, _ = ndimage.label(magenta(out))
    bords = set(np.unique(np.concatenate([lab[0], lab[:, 0], lab[:, -1]]))) - {0}
    fond = np.isin(lab, list(bords))
    r, g, b = out[..., 0], out[..., 1], out[..., 2]
    fond |= (b > g + 35) & (r > g + 35) & ndimage.binary_dilation(fond)  # frange rose
    out[magenta(out) & ~fond] = (20, 16, 23)  # magenta enfermé : contour sombre
    rgba = np.dstack([np.clip(out, 0, 255), np.where(fond, 0, 255)]).astype(np.uint8)
    rgba[fond] = 0
    ys, xs = np.nonzero(rgba[..., 3])
    cadre = np.zeros((PORTRAIT, PORTRAIT, 4), np.uint8)
    morceau = rgba[ys.min():ys.min() + PORTRAIT, xs.min():xs.min() + PORTRAIT]
    cadre[:morceau.shape[0], :morceau.shape[1]] = morceau
    return Image.fromarray(cadre, 'RGBA')


if __name__ == '__main__':
    os.makedirs(SORTIE, exist_ok=True)
    for id, (marche, port) in TENUES.items():
        if marche:
            planche(os.path.join(SOURCE, marche)).save(f'{SORTIE}/avatar-tenue-{id}.png')
        portrait(os.path.join(SOURCE, port)).save(f'{SORTIE}/portrait-{id}.png')
        print('ok', id)

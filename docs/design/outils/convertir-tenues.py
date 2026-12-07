# Tenues du dressing : convertit les images IA de quentin (dans D:\Quentin\projet-perso) en PNG
# transparents pixel art, au format EXACT de perso.png (tenue Classique).
#
# 1. Planches de marche (avatar-tenu-*.jpg, 3 colonnes × 4 lignes sur fond blanc) :
#    - fond = blanc relié aux bords (flood fill, tolérance JPEG) → les blancs DANS le perso restent ;
#    - chaque image est d'abord relue sur SA grille d'origine (~23 px par pixel → ~21×30 px nets) ;
#    - puis ramenée à 16×24 (taille de Classique) en retirant les lignes / colonnes qui répètent leur
#      voisine (aplats) : yeux, contours et jambes sont gardés ;
#    - contour sombre autour des pieds, profil droit = profil gauche en miroir (même visage) ;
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
# pieds_blancs : la tenue a des chaussures blanches (sinon le blanc près des pieds est un défaut)
TENUES = {
    'classique': (None, 'avatar_dialogue_portfolio.jpg', True),
    'carreaux': ('avatar-tenu-jean-carreau.jpg', 'avatar_dialogue_jean_carreau_portfolio.jpg', False),
    'jaune': ('avatar-tenu-chemise-jaunejpg.jpg', 'avatar_dialogue_chemise_jaune_portfolio.jpg', True),
    'diable': ('avatar-tenu-diable.jpg', 'avatar_dialogue_diable_portfolio.jpg', False),
    'noel': ('avatar-tenu-noel.jpg', 'avatar_dialogue_noel_portfolio.jpg', True),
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


def pas_grille(a, ax, mini=20, maxi=27):
    d = (np.abs(np.diff(a, axis=ax)).sum(axis=2) > 60).sum(axis=1 - ax)
    k = np.arange(len(d))
    return max(np.arange(mini, maxi, 0.01), key=lambda p: abs((d * np.exp(2j * np.pi * k / p)).sum()))


def phase(profil, p):
    k = np.arange(len(profil))
    return (np.angle((profil * np.exp(2j * np.pi * k / p)).sum()) / (2 * np.pi) * p) % p


def images_natives(src):
    """Chaque image de la planche, relue sur SA grille d'origine (~23 px par pixel) : ~21×30 px."""
    a = np.array(Image.open(src).convert('RGB')).astype(int)
    H, W, _ = a.shape
    fig = detourer_blanc(a)
    px, py = pas_grille(a, 1), pas_grille(a, 0)
    cw, ch = W / 3, H / 4
    res = {}
    for r in range(4):
        for c in range(3):
            x0, y0, x1, y1 = int(c * cw), int(r * ch), int((c + 1) * cw), int((r + 1) * ch)
            sa, m = a[y0:y1, x0:x1], fig[y0:y1, x0:x1]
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
            ox = phase((np.abs(np.diff(sa, axis=1)).sum(axis=2) > 60).sum(axis=0), px)
            oy = phase((np.abs(np.diff(sa, axis=0)).sum(axis=2) > 60).sum(axis=1), py)
            nx, ny = int((sa.shape[1] - ox) / px), int((sa.shape[0] - oy) / py)
            out = np.zeros((ny, nx, 4), np.uint8)
            for j in range(ny):
                for i in range(nx):
                    xa, ya = ox + i * px, oy + j * py
                    zone = (slice(int(ya + 0.3 * py), int(ya + 0.7 * py)), slice(int(xa + 0.3 * px), int(xa + 0.7 * px)))
                    mm = garder[zone]
                    if mm.size == 0 or mm.mean() < 0.5:
                        continue
                    out[j, i] = (*np.median(sa[zone][mm], axis=0), 255)
            res[(r, c)] = out
    return res


def ecart(a, b):
    alpha = (a[..., 3] > 0) != (b[..., 3] > 0)
    deux = (a[..., 3] > 0) & (b[..., 3] > 0)
    couleur = deux & (np.abs(a[..., :3].astype(int) - b[..., :3].astype(int)).sum(-1) > 45)
    return int(alpha.sum() + couleur.sum())


def retirer(images, n, axe):
    """Retire n lignes (axe 0) ou colonnes (axe 1), les MÊMES pour les 3 images d'une direction :
    celles qui ressemblent le plus à leur voisine (aplat de cheveux, de veste…). Les yeux, les
    contours et les jambes, qui changent d'une ligne à l'autre, restent."""
    for _ in range(n):
        L = images[0].shape[axe]
        couts = []
        for k in range(L):
            if axe == 0 and k >= L - 2:  # la semelle et le contour du bas ne partent jamais
                couts.append(1e9)
                continue
            cout = 0
            for f in images:
                g = f if axe == 0 else f.transpose(1, 0, 2)
                if g[k, ..., 3].sum() == 0:
                    cout -= 1
                    continue
                voisins = [ecart(g[k], g[k - 1]) if k > 0 else 1e6, ecart(g[k], g[k + 1]) if k < L - 1 else 1e6]
                poids = 3 if (axe == 0 and k >= L - 8) or (axe == 1 and abs(k - L / 2) < 4) else 1
                cout += min(voisins) * poids
            couts.append(cout)
        k = int(np.argmin(couts))
        images = [np.delete(f, k, axis=axe) for f in images]
    return images


def direction(images):
    """3 images natives d'une direction → 3 images 16×24, pieds en bas, tête au même endroit."""
    H = max(f.shape[0] for f in images)
    W = max(f.shape[1] for f in images) + 8
    alignees = []
    for f in images:
        _, xs = np.nonzero(f[3:15, :, 3])  # centre de la tête : stable pendant la marche
        g = np.zeros((H, W, 4), np.uint8)
        dx = int(round(W / 2 - (xs.min() + xs.max() + 1) / 2))
        g[H - f.shape[0]:, dx:dx + f.shape[1]] = f
        alignees.append(g)
    ys, xs = np.nonzero(np.any([f[..., 3] > 0 for f in alignees], axis=0))
    images = [f[ys.min():ys.max() + 1, xs.min():xs.max() + 1] for f in alignees]
    if images[0].shape[0] > 24:
        images = retirer(images, images[0].shape[0] - 24, 0)
    if images[0].shape[1] > 16:
        images = retirer(images, images[0].shape[1] - 16, 1)
    sortie = []
    for f in images:
        g = np.zeros((24, 16, 4), np.uint8)
        dx = (16 - f.shape[1]) // 2
        g[24 - f.shape[0]:, dx:dx + f.shape[1]] = f
        sortie.append(g)
    return sortie


def planche(src, pieds_blancs):
    nat = images_natives(src)
    p = np.zeros((96, 48, 4), np.uint8)
    for r in range(3):
        images = [nat[(r, c)].copy() for c in range(3)]
        for f in images:
            haut = np.nonzero(f[..., 3].any(1))[0][0]
            z = f[haut:haut + 3]
            z[z[..., :3].min(-1) > 200] = 0  # petits carrés blancs de l'IA entre les pointes des cheveux
            if not pieds_blancs:
                z = f[-4:]
                z[z[..., :3].min(-1) > 190] = 0  # blanc parasite sous les pieds
        for c, g in enumerate(direction(images)):
            if r == 1 and not pieds_blancs:
                # de dos : bande claire parasite au-dessus des jambes → couleur du pantalon
                for y in range(22, 12, -1):
                    for x in range(16):
                        if g[y, x, 3] and g[y, x, :3].min() > 150 and g[y + 1, x, 3]:
                            g[y, x] = g[y + 1, x]
            p[r * 24:(r + 1) * 24, c * 16:(c + 1) * 16] = g
    # contour sombre autour des pieds : pixel clair au bord du vide (4 lignes du bas) → contour
    for r in range(3):
        for c in range(3):
            f = p[r * 24:(r + 1) * 24, c * 16:(c + 1) * 16]
            plein = f[..., 3] > 0
            vide = np.pad(~plein, 1, constant_values=True)
            bord = vide[:-2, 1:-1] | vide[2:, 1:-1] | vide[1:-1, :-2] | vide[1:-1, 2:]
            m = plein & bord & (f[..., :3].astype(int).mean(-1) > 110)
            m[:20] = False
            f[m] = (20, 16, 23, 255)
    # droite = gauche en miroir : le même visage des deux côtés
    for c in range(3):
        p[72:96, c * 16:(c + 1) * 16] = p[48:72, c * 16:(c + 1) * 16][:, ::-1]
    q = Image.fromarray(p[..., :3]).quantize(colors=28, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    res = np.dstack([np.array(q.convert('RGB')), p[..., 3]])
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
    for id, (marche, port, pieds_blancs) in TENUES.items():
        if marche:
            planche(os.path.join(SOURCE, marche), pieds_blancs).save(f'{SORTIE}/avatar-tenue-{id}.png')
        portrait(os.path.join(SOURCE, port)).save(f'{SORTIE}/portrait-{id}.png')
        print('ok', id)

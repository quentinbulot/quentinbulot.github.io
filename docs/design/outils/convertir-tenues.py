# Tenues du dressing : convertit les images IA de quentin (dans D:\Quentin\projet-perso) en PNG
# transparents pixel art, tous au même format de planche (cases 24×32).
#
# 1. Planches de marche (avatar-tenu-*.jpg, 3 colonnes × 4 lignes sur fond blanc) :
#    - fond = blanc relié aux bords (flood fill, tolérance JPEG) → les blancs DANS le perso restent ;
#    - chaque image est relue sur SA grille d'origine (~23 px par pixel → ~21×30 px nets), SANS
#      réduction ni retouche (demande de quentin : « qu'ils ressemblent à ça ») ;
#    - rangée dans une case 24×32 (pieds en bas, tête centrée) : planche 72×128 ;
#    - seuls nettoyages : carrés blancs entre les pointes des cheveux, blanc parasite sous les pieds ;
# 2. Pose JoJo-dachi de chaque tenue (pose-<id>.png, 4 images 32×32), faite depuis son image de face.
#    - sortie 48×96 : lignes bas / haut / gauche / droite, colonnes immobile / pas A / pas B.
# 2. Portraits de dialogue (avatar_dialogue_*.jpg, fond magenta #FF00FF, grille ~24,4 px) :
#    - recalage sur la grille de l'image (1 pixel avatar = 1 pixel jeu) ;
#    - chroma-key magenta relié aux bords + nettoyage de la frange rose autour des contours ;
#    - cadrage commun 72×72 : haut de la tête en haut, bord gauche du buste à gauche.
#
# Usage (depuis le dossier portfolio) :  python docs/design/outils/convertir-tenues.py ..
# (cherche les .jpg dans le dossier donné, par défaut D:\Quentin\projet-perso)
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage

SOURCE = sys.argv[1] if len(sys.argv) > 1 else '..'
SORTIE = 'public/assets/sprites/perso/tenues'

# id de la tenue : (planche de marche ou None = perso.png d'origine, portrait)
# pieds_blancs : la tenue a des chaussures blanches (sinon le blanc près des pieds est un défaut)
TENUES = {
    'classique': ('avatar-tenu-original.jpg', 'avatar_dialogue_portfolio.jpg', True),  # 7 déc 13h : remplace perso.png
    'carreaux': ('avatar-tenu-jean-carreau.jpg', 'avatar_dialogue_jean_carreau_portfolio.jpg', False),
    'jaune': ('avatar-tenu-chemise-jaune.jpg',  # 2e version (7 déc midi)
              'avatar_dialogue_chemise_jaune_portfolio.jpg', True),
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


# Format commun de TOUTES les planches : 3 × 4 images de 24×32 (72×128). Les planches de quentin
# gardent leur taille d'origine (~21×30 px, AUCUNE réduction ni retouche du dessin) ; Classique
# (16×24, perso.png) est recopiée au même format, pieds en bas, centrée.
CASE_L, CASE_H = 24, 32


def placer(f, cx):
    """Image native → case 24×32 : pieds sur la dernière ligne, centre de la tête en cx."""
    g = np.zeros((CASE_H, CASE_L, 4), np.uint8)
    ys, xs = np.nonzero(f[..., 3])
    f = f[:ys.max() + 1]
    dx = int(round(CASE_L / 2 - cx))
    for y in range(f.shape[0]):
        gy = CASE_H - f.shape[0] + y
        if gy < 0:
            continue
        for x in range(f.shape[1]):
            gx = x + dx
            if 0 <= gx < CASE_L and f[y, x, 3]:
                g[gy, gx] = f[y, x]
    return g


def planche(src, pieds_blancs):
    nat = images_natives(src)
    p = np.zeros((CASE_H * 4, CASE_L * 3, 4), np.uint8)
    for r in range(4):
        images = [nat[(r, c)].copy() for c in range(3)]
        centres = []
        for f in images:
            haut = np.nonzero(f[..., 3].any(1))[0][0]
            z = f[haut:haut + 3]
            z[z[..., :3].min(-1) > 200] = 0  # petits carrés blancs de l'IA entre les pointes des cheveux
            bas = np.nonzero(f[..., 3].any(1))[0][-1]
            if not pieds_blancs:
                z = f[bas - 3:bas + 1]
                z[z[..., :3].min(-1) > 190] = 0  # blanc parasite sous les pieds
                if r == 1:  # de dos : bande claire parasite au-dessus des jambes → couleur du pantalon
                    for y in range(bas - 1, bas - 10, -1):
                        for x in range(f.shape[1]):
                            if f[y, x, 3] and f[y, x, :3].min() > 150 and f[y + 1, x, 3]:
                                f[y, x] = f[y + 1, x]
            _, xs = np.nonzero(f[haut + 3:haut + 15, :, 3])  # centre de la tête : stable pendant la marche
            centres.append((xs.min() + xs.max() + 1) / 2)
        for c, f in enumerate(images):
            # même décalage pour les 3 images d'une direction (la tête ne tremble pas)
            p[r * CASE_H:(r + 1) * CASE_H, c * CASE_L:(c + 1) * CASE_L] = placer(f, centres[c])
    q = Image.fromarray(p[..., :3]).quantize(colors=40, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    res = np.dstack([np.array(q.convert('RGB')), p[..., 3]])
    res[res[..., 3] == 0] = 0
    return Image.fromarray(res, 'RGBA')


def planche_classique(perso):
    """perso.png (16×24 par image) recopiée telle quelle dans des cases 24×32."""
    a = np.array(Image.open(perso).convert('RGBA'))
    p = np.zeros((CASE_H * 4, CASE_L * 3, 4), np.uint8)
    for r in range(4):
        for c in range(3):
            p[r * CASE_H + 8:(r + 1) * CASE_H, c * CASE_L + 4:c * CASE_L + 20] = a[r * 24:(r + 1) * 24, c * 16:(c + 1) * 16]
    return Image.fromarray(p, 'RGBA')


# ---------- Pose JoJo-dachi (touches J O J O) ----------
# Même pose que l'ancienne pose-jojo.png, refaite pour CHAQUE tenue depuis son image de face.
L, H, PL = CASE_L, CASE_H, 32


def etendue(f):
    rows = []
    for y in range(H):
        xs = np.nonzero(f[y, :, 3])[0]
        rows.append((xs.min(), xs.max()) if len(xs) else None)
    return rows

def analyse(f):
    rows = etendue(f)
    larg = [r[1]-r[0]+1 if r else 0 for r in rows]
    top = next(y for y in range(H) if rows[y])
    # cou : ligne la plus étroite entre top+8 et top+20
    cou = min(range(top+8, top+20), key=lambda y: larg[y])
    # bras : lignes sous le cou où la largeur >= max(larg sous cou) - 1
    m = max(larg[cou:])
    b0 = next(y for y in range(cou, H) if larg[y] >= m - 4)
    b1 = max(y for y in range(cou, H) if larg[y] >= m - 3)
    jambes = int(np.median(larg[-4:]))
    A = max(4, (m - jambes) // 2 + 1)
    return rows, top, cou, b0, b1, A

def pose(f):
    """Pose JoJo-dachi (4 images 32×32) fabriquée à partir de l'image de face de la tenue :
    jambes écartées, main droite qui monte devant l'œil, bras gauche tendu sur le côté."""
    rows, top, cou, b0, b1, A = analyse(f)
    xl = min(rows[y][0] for y in range(b0, b1+1)); xr = max(rows[y][1] for y in range(b0, b1+1))
    brasG = f[b0:b1+1, xl:xl+A].copy(); brasD = f[b0:b1+1, xr-A+1:xr+1].copy()
    corps = f.copy()
    corps[b0:b1+1, xl:xl+A] = 0; corps[b0:b1+1, xr-A+1:xr+1] = 0
    # contour sur les nouveaux bords du torse
    noir = np.array([10, 8, 12, 255], np.uint8)
    for y in range(b0, b1+1):
        for x in (xl+A, xr-A):
            if corps[y, x, 3]: corps[y, x] = noir
    hanche = b1 + 1
    cx = (xl + xr) // 2
    def jambes(img, d):
        out = img.copy()
        out[hanche:, :] = 0
        g = img[hanche:, :cx+1]; dr = img[hanche:, cx+1:]
        for y in range(g.shape[0]):
            for x in range(g.shape[1]):
                if g[y, x, 3] and 0 <= x - d: out[hanche+y, x-d] = g[y, x]
            for x in range(dr.shape[1]):
                if dr[y, x, 3] and cx+1+x+d < img.shape[1]: out[hanche+y, cx+1+x+d] = dr[y, x]
        return out
    def poser(base, couche, x, y):
        h, w = couche.shape[:2]
        for j in range(h):
            for i in range(w):
                if couche[j, i, 3] and 0 <= y+j < H and 0 <= x+i < base.shape[1]:
                    base[y+j, x+i] = couche[j, i]
    def case(img):
        c = np.zeros((H, PL, 4), np.uint8); c[:, 4:4+L] = img; return c
    images = [case(f)]
    oeil = top + round(0.5 * (cou - top))
    def leve(montee):
        # bras retourné (main en haut), allongé jusqu'à l'épaule
        b = brasD[::-1]
        haut = b0 - montee
        manque = (b0 + 1) - (haut + b.shape[0])
        if manque > 0: b = np.concatenate([b] + [b[-2:-1]] * manque, axis=0)
        return b, haut
    hor = np.rot90(brasG, -1)  # main vers la gauche
    while hor.shape[1] < 8:  # bras tendu assez long : on rallonge la manche côté épaule
        hor = np.concatenate([hor, hor[:, -2:-1]], axis=1)
    # 1 : jambes s'écartent un peu, main droite qui monte (à l'épaule)
    i1 = case(jambes(corps, 1)); poser(i1, brasG, xl+4, b0)
    b, h = leve((b1 - b0) // 2); poser(i1, b, xr-A+1+4, h); images.append(i1)
    # 2 : main sur le visage, bras gauche qui part sur le côté
    i2 = case(jambes(corps, 2)); b, h = leve(b0 - oeil); poser(i2, b, xr-A+1+4-1, h)
    poser(i2, hor, xl+4-hor.shape[1]+A, b0+1); images.append(i2)
    # 3 : pose finale : bras gauche tendu, main devant l'œil
    i3 = case(jambes(corps, 2)); b, h = leve(b0 - oeil + 1); poser(i3, b, xr-A+1+4-2, h)
    poser(i3, hor, xl+4-hor.shape[1]+A-2, b0); images.append(i3)
    # miettes isolées (bouts de main restés près des hanches) : retirées
    for im in images:
        lab, n = ndimage.label(im[..., 3] > 0)
        if n > 1:
            t = ndimage.sum(im[..., 3] > 0, lab, range(1, n+1)); g = int(np.argmax(t)) + 1
            for k in range(1, n+1):
                if k != g and t[k-1] < 8: im[lab == k] = 0
    return np.concatenate(images, axis=1)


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
        else:
            planche_classique('public/assets/sprites/perso/perso.png').save(f'{SORTIE}/avatar-tenue-{id}.png')
        face = np.array(Image.open(f'{SORTIE}/avatar-tenue-{id}.png'))[:CASE_H, :CASE_L]
        Image.fromarray(pose(face)).save(f'{SORTIE}/pose-{id}.png')
        portrait(os.path.join(SOURCE, port)).save(f'{SORTIE}/portrait-{id}.png')
        print('ok', id)

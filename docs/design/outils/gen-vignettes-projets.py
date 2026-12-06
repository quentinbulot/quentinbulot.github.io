# Vignettes « pixelisées » des projets pour la fenêtre Projets de l'OS.
# Chaque capture (public/assets/projets/<id>.jpg|png) est recadrée en 16:9 depuis le haut,
# réduite à 72×40 px puis ramenée à 32 couleurs (sans tramage) : affichée ×3, elle colle à la DA.
# La capture nette reste utilisée dans la fiche du projet.
# Usage : python gen-vignettes-projets.py <dossier public/assets/projets>
import sys, pathlib
from PIL import Image

L, H = 72, 40
dossier = pathlib.Path(sys.argv[1])
sortie = dossier / 'vignettes'
sortie.mkdir(exist_ok=True)

for f in sorted(list(dossier.glob('*.jpg')) + list(dossier.glob('*.png'))):
    im = Image.open(f).convert('RGB')
    h = round(im.width * H / L)               # hauteur du cadre 16:9 (environ)
    if h <= im.height:
        im = im.crop((0, 0, im.width, h))      # on garde le haut de la page
    else:                                      # image trop « large » : on coupe les côtés
        w = round(im.height * L / H)
        x = (im.width - w) // 2
        im = im.crop((x, 0, x + w, im.height))
    im = im.resize((L, H), Image.LANCZOS)
    im = im.quantize(colors=32, dither=Image.Dither.NONE).convert('RGB')
    im.save(sortie / (f.stem + '.png'))
    print('ok', f.name)

# Personnage PROVISOIRE (Phase 1) : 4 images fixes 16x24, une par direction.
# Ordre dans la planche : 0 = bas (face), 1 = haut (dos), 2 = gauche, 3 = droite.
# Sera remplacé par le vrai perso animé en Phase 4. Palette Endesga 32.
# Usage : python gen-perso-provisoire.py <dossier_sortie>
from PIL import Image, ImageDraw
import sys, os
OUT = sys.argv[1]
HEX = dict(nd="#181425", ink="#3a4466", hair="#3f2832", skin="#e8b796", skin_d="#c28569",
           sweat="#124e89", sweat_d="#0e3a6b", jean="#5a6988", white="#ffffff", gl="#c0cbdc")
P = {k: tuple(int(v[i:i+2], 16) for i in (1, 3, 5)) for k, v in HEX.items()}

def frame(dir):
    im = Image.new("RGBA", (16, 24), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    d.ellipse([3, 21, 12, 23], fill=(24, 20, 37, 90))              # ombre au sol
    # jambes + baskets blanches
    d.rectangle([5, 16, 10, 20], fill=P["jean"]); d.line([7, 17, 8, 17], fill=P["ink"]) if dir < 2 else None
    d.rectangle([4, 20, 7, 21], fill=P["white"]); d.rectangle([8, 20, 11, 21], fill=P["white"])
    # buste (sweat bleu)
    d.rectangle([4, 10, 11, 16], fill=P["sweat"]); d.line([4, 16, 11, 16], fill=P["sweat_d"])
    if dir < 2:  # bras de chaque côté
        d.rectangle([3, 11, 3, 15], fill=P["sweat_d"]); d.rectangle([12, 11, 12, 15], fill=P["sweat_d"])
        d.point((3, 16), fill=P["skin"]); d.point((12, 16), fill=P["skin"])
    else:        # profil : un bras devant le buste
        x = 7 if dir == 2 else 8
        d.rectangle([x, 11, x, 15], fill=P["sweat_d"]); d.point((x, 16), fill=P["skin"])
    # tête
    d.rectangle([4, 2, 11, 9], fill=P["skin"]); d.line([4, 9, 11, 9], fill=P["skin_d"])
    d.rectangle([4, 1, 11, 3], fill=P["hair"])                     # cheveux courts
    if dir == 0:   # face : yeux
        d.point((6, 6), fill=P["nd"]); d.point((9, 6), fill=P["nd"])
    elif dir == 1: # dos : cheveux partout
        d.rectangle([4, 1, 11, 8], fill=P["hair"])
    else:          # profil : nuque côté opposé + un œil
        if dir == 2:
            d.rectangle([9, 1, 11, 7], fill=P["hair"]); d.point((5, 6), fill=P["nd"])
        else:
            d.rectangle([4, 1, 6, 7], fill=P["hair"]); d.point((10, 6), fill=P["nd"])
    # contour sombre pour détacher le perso du parquet
    px = im.load(); bord = []
    for y in range(24):
        for x in range(16):
            if px[x, y][3] == 0 and y < 21:
                for dx, dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    X, Y = x+dx, y+dy
                    if 0 <= X < 16 and 0 <= Y < 21 and px[X, Y][3] == 255:
                        bord.append((x, y)); break
    for p in bord: px[p] = P["nd"] + (255,)
    return im

planche = Image.new("RGBA", (64, 24), (0, 0, 0, 0))
for i in range(4): planche.paste(frame(i), (i * 16, 0))
os.makedirs(OUT, exist_ok=True)
planche.save(f"{OUT}/perso-provisoire.png")
planche.resize((256, 96), Image.NEAREST).save(f"{OUT}/apercu-perso-x4.png")

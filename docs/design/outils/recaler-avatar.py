# Recale l'avatar (image IA 2048×2048, fond magenta) sur sa grille de pixels et détoure le fond.
import sys
from PIL import Image
import numpy as np
src = np.asarray(Image.open(sys.argv[1]).convert('RGB')).astype(int)
SX, OX, SY, OY = 24.35, 14.5, 24.5, 22.5   # taille d'un « gros pixel » et décalage de la grille
nx = int((src.shape[1] - OX) // SX); ny = int((src.shape[0] - OY) // SY)
out = np.zeros((ny, nx, 4), np.uint8)
for j in range(ny):
  for i in range(nx):
    cx = OX + (i + 0.5) * SX; cy = OY + (j + 0.5) * SY
    blk = src[int(cy) - 6:int(cy) + 6, int(cx) - 6:int(cx) + 6].reshape(-1, 3)
    c = np.median(blk, axis=0)
    magenta = c[0] > 180 and c[1] < 110 and c[2] > 180
    out[j, i] = (0, 0, 0, 0) if magenta else (*c.astype(np.uint8), 255)
im = Image.fromarray(out, 'RGBA')
im = im.crop(im.getbbox())
print(im.size)
im.save(sys.argv[2])

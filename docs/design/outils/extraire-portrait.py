# Portrait des dialogues, EXTRAIT du visuel de référence (docs/design/refs/concept-avatar-dialogue.png).
# Choisi par quentin le 6 déc à la place du portrait dessiné (gen-portrait.py, gardé en essai).
# 1) réduit le buste en 96×96 (médiane de chaque bloc 3×3)  2) efface le décor et la boîte du visuel.
# Usage : python extraire-portrait.py <concept.png> <sortie.png>
import sys
from collections import deque
from PIL import Image
src=Image.open(sys.argv[1]).convert('RGB')
X0,Y0,S,N=24,588,3,96
img=Image.new('RGBA',(N,N))
for j in range(N):
  for i in range(N):
    blk=[src.getpixel((X0+i*S+dx,Y0+j*S+dy)) for dx in range(3) for dy in range(3)]
    blk.sort(key=sum); img.putpixel((i,j),blk[4]+(255,))
im=img; P=im.load()
def brun(p): r,g,b=p[:3]; return r>b+25 and sum(p[:3])<480
def sombre(p): return sum(p[:3])<200
vide=[[False]*N for _ in range(N)]
# 1) haut (lignes 0..43) : remplissage depuis les bords, à travers le décor de la chambre
q=deque([(x,0) for x in range(N)]+[(0,y) for y in range(44)]+[(N-1,y) for y in range(44)])
while q:
  x,y=q.popleft()
  if not(0<=x<N and 0<=y<44) or vide[y][x]: continue
  p=P[x,y]
  if brun(p) or sombre(p): continue
  vide[y][x]=True; q.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
# 2) lignes du bord de la boîte (44..50) : effacer les couleurs de la boîte en partant de chaque côté
BOITE=[(31,31,43),(30,37,66),(30,39,70),(161,165,177),(190,199,216),(36,32,33),(192,177,156)]
def de_boite(p):
  if sum(p[:3])>640 and max(p[:3])-min(p[:3])<20: return True  # blanc du liseré
  if p[2] > p[0] + 10: return True  # bleuté : mur, marine, gris bleu
  return any(sum(abs(a-b) for a,b in zip(p[:3],c))<16 for c in BOITE)
for y in range(44,51):
  for rng in (range(N), range(N-1,-1,-1)):
    for x in rng:
      if vide[y][x]: continue
      if not de_boite(P[x,y]): break
      vide[y][x]=True
# 3) fond marine de la boîte (51+) : depuis les bords, couleurs proches de (30,39,70)
def marine(p): return sum(abs(a-b) for a,b in zip(p[:3],(30,39,70)))<22
q=deque([(0,y) for y in range(51,N)]+[(N-1,y) for y in range(51,N)]+[(x,51) for x in range(N)])
while q:
  x,y=q.popleft()
  if not(0<=x<N and 51<=y<N) or vide[y][x]: continue
  if not marine(P[x,y]): continue
  vide[y][x]=True; q.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
for y in range(N):
  for x in range(N):
    if vide[y][x]: P[x,y]=(0,0,0,0)
# 4) restes du décor collés aux cheveux : effacés à la main (rectangles repérés sur la grille)
for x0,y0,x1,y1 in ((0,0,27,27),(76,19,95,35),(0,28,22,45)):
  for y in range(y0,y1+1):
    for x in range(x0,x1+1): P[x,y]=(0,0,0,0)
# 5) garder seulement le plus grand morceau (supprime les restes de décor isolés)
op=[[P[x,y][3]>0 for x in range(N)] for y in range(N)]
seen=[[False]*N for _ in range(N)]; comps=[]
for y0 in range(N):
  for x0 in range(N):
    if op[y0][x0] and not seen[y0][x0]:
      comp=[]; q=deque([(x0,y0)]); seen[y0][x0]=True
      while q:
        x,y=q.popleft(); comp.append((x,y))
        for nx,ny in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
          if 0<=nx<N and 0<=ny<N and op[ny][nx] and not seen[ny][nx]:
            seen[ny][nx]=True; q.append((nx,ny))
      comps.append(comp)
comps.sort(key=len, reverse=True)  # le plus grand morceau en premier
for c in comps[1:]:
  for x,y in c: P[x,y]=(0,0,0,0)
im.save(sys.argv[2])

# 6) Version pleine résolution (choisie par quentin) : le visuel d'origine, 288×288,
#    avec le même détourage agrandi ×3. Usage : 3e argument = sortie HD
if len(sys.argv) > 3:
  hd = src.crop((X0, Y0, X0 + N * S, Y0 + N * S)).convert('RGBA')
  masque = im.getchannel('A').resize((N * S, N * S), Image.NEAREST)
  hd.putalpha(masque)
  hd.save(sys.argv[3])
  # Nettoie le liseré clair laissé par le décor au bord des cheveux (2 passes)
  H = hd.load(); T = N * S
  for _ in range(2):
    a_effacer = []
    for y in range(T):
      for x in range(T):
        p = H[x, y]
        if p[3] == 0 or sum(p[:3]) < 330 or p[0] > p[2] + 40:
          continue  # sombre ou peau/cheveux : on garde
        if any(0 <= x + dx < T and 0 <= y + dy < T and H[x + dx, y + dy][3] == 0
               for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1))):
          a_effacer.append((x, y))
    for x, y in a_effacer:
      H[x, y] = (0, 0, 0, 0)
  hd.save(sys.argv[3])

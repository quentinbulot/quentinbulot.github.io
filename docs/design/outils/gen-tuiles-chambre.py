# Chambre v2 : tuiles 16x16 + meubles (sprites séparés) + aperçu 14x11.
# Palette Endesga 32 (docs/design/palette.md). Usage : python3 gen2.py <dossier_sortie>
from PIL import Image, ImageDraw
import sys, os
OUT=sys.argv[1]; T=16; W,H=14*T,11*T
HEX=dict(navy="#262b44",nd="#181425",ink="#3a4466",turq="#0099db",turq_d="#0e7ab0",white="#ffffff",
  gl="#c0cbdc",g="#8b9bb4",gd="#5a6988",wl="#ead4aa",beige="#e8b796",wood="#e4a672",wm="#c28569",
  beam="#b86f50",bd="#733e39",sun="#fee761",orange="#feae34",red="#e43b44",green="#63c74d",
  green_d="#3e8948",blue="#124e89",pink="#f6757a",cyan="#2ce8f5",teal="#265c42")
P={k:tuple(int(v[i:i+2],16) for i in (1,3,5)) for k,v in HEX.items()}
def img(w,h): return Image.new("RGBA",(w,h),(0,0,0,0))
def save(im,name): os.makedirs(f"{OUT}/sprites",exist_ok=True); im.save(f"{OUT}/sprites/{name}.png")

# ---------- TUILES ----------
def floor(off):
    im=img(T,T); d=ImageDraw.Draw(im); d.rectangle([0,0,15,15],fill=P["wl"])
    for i,ox in enumerate(off):
        d.line([0,i*4+3,15,i*4+3],fill=P["beige"])
        if ox is not None: d.line([ox,i*4,ox,i*4+2],fill=P["beige"])
    return im
fa,fb=floor([3,None,11,None]),floor([None,7,None,14])
def wall(kind):
    im=img(T,T); d=ImageDraw.Draw(im); d.rectangle([0,0,15,15],fill=P["navy"])
    if kind=="top":
        d.rectangle([0,0,15,3],fill=P["beam"]); d.line([0,0,15,0],fill=P["bd"]); d.line([0,4,15,4],fill=P["bd"])
    if kind=="bot":
        d.line([0,5,15,5],fill=P["white"]); d.rectangle([0,6,15,14],fill=P["turq"])
        d.line([0,6,15,6],fill=P["turq_d"]); d.line([0,15,15,15],fill=P["nd"])
    return im
wt,wm_,wb=wall("top"),wall("mid"),wall("bot")
ts=img(8*T,T)
for i,t in enumerate([fa,fb,wt,wm_,wb]): ts.paste(t,(i*T,0))

# ---------- MEUBLES ----------
def bed():  # 46x56 (lit double), tête de lit foncée EN BAS (mur sud), pied vers le haut
    w=46; R=w-1; im=img(w,56); d=ImageDraw.Draw(im)
    d.rectangle([0,0,R,49],fill=P["wl"],outline=P["ink"])           # cadre bois clair
    d.rectangle([2,2,R-2,46],fill=P["white"])                         # couette
    for x in range(6,R-1,5): d.line([x,4,x,37],fill=P["wl"])         # fins carreaux beiges doux
    for y in range(7,38,5): d.line([2,y,R-2,y],fill=P["wl"])
    d.line([2,2,R-2,2],fill=P["gl"]); d.line([R-2,3,R-2,46],fill=P["gl"])
    d.rectangle([2,38,R-2,40],fill=P["gl"])                           # rabat replié
    for x0 in (3,24):                                                 # 2 oreillers
        d.rounded_rectangle([x0,40,x0+18,47],radius=2,fill=P["white"],outline=P["g"])
        d.line([x0+1,46,x0+17,46],fill=P["gl"]); d.line([x0+17,42,x0+17,46],fill=P["gl"]); d.point((x0+3,42),fill=P["wl"])
    d.rectangle([0,48,R,55],fill=P["navy"],outline=P["nd"])           # tête de lit foncée
    d.line([1,49,R-1,49],fill=P["ink"])
    return im
def chevet():  # table de chevet blanche 14x16, contre le mur sud : cadre photo + bijoux dessus
    im=img(14,16); d=ImageDraw.Draw(im)
    d.rectangle([0,4,13,15],fill=P["white"],outline=P["ink"]); d.line([1,12,12,12],fill=P["gl"])   # dessus + face
    d.rectangle([1,0,6,7],fill=P["bd"]); d.rectangle([2,1,5,6],fill=P["wl"])   # cadre « ma sœur et moi petits »
    d.point((3,4),fill=P["beam"]); d.point((4,5),fill=P["beam"]); d.point((3,3),fill=P["bd"]); d.point((4,4),fill=P["bd"])
    d.arc([7,6,11,10],0,360,fill=P["orange"])                            # chaîne dorée
    d.point((9,7),fill=P["white"]); d.point((11,10),fill=P["gl"]); d.point((8,10),fill=P["orange"])  # bague, boucle
    return im
def etagere_basse():  # petite étagère blanche 28x20 contre le mur sud : boule 4 étoiles + Hollow Knight
    im=img(28,20); d=ImageDraw.Draw(im)
    d.rectangle([0,8,27,19],fill=P["white"],outline=P["ink"]); d.line([1,16,26,16],fill=P["gl"])  # meuble
    d.rectangle([5,6,12,8],fill=P["wm"])                                  # socle
    d.ellipse([5,0,12,7],fill=P["orange"],outline=P["beam"]); d.point((6,1),fill=P["white"])  # boule de cristal
    for p in ((7,3),(10,3),(8,5),(10,5)): d.point(p,fill=P["red"])          # 4 étoiles
    # mini chevalier façon Hollow Knight (dessin perso) : masque blanc à cornes, cape sombre
    d.point((16,0),fill=P["white"]); d.point((20,0),fill=P["white"])     # cornes
    d.rectangle([16,1,20,4],fill=P["white"]); d.point((17,3),fill=P["nd"]); d.point((19,3),fill=P["nd"])  # masque + yeux
    d.polygon([(15,5),(21,5),(22,9),(14,9)],fill=P["navy"],outline=P["nd"])    # cape
    d.line([23,2,23,8],fill=P["gl"]); d.point((23,1),fill=P["white"])    # aiguillon (épée)
    return im
def rug():  # tapis rond beige/taupe
    im=img(52,34); d=ImageDraw.Draw(im)
    d.ellipse([0,0,51,33],fill=P["beige"],outline=P["wm"]); d.ellipse([5,4,46,29],outline=P["wl"])
    for p in ((14,10),(26,8),(38,14),(20,22),(32,24),(10,17),(42,20)): d.point(p,fill=P["wm"])
    return im
def desk():  # bureau noir 64x48 : 2 écrans, tapis topo, micro, casque
    im=img(64,48); d=ImageDraw.Draw(im)
    for x0 in (8,32):                                                  # 2 écrans
        d.rectangle([x0,2,x0+22,17],fill=P["nd"],outline=P["ink"]); d.rectangle([x0+2,4,x0+20,15],fill=P["blue"])
        d.line([x0+4,7,x0+12,7],fill=P["cyan"]); d.line([x0+4,10,x0+16,10],fill=P["g"]); d.line([x0+4,12,x0+9,12],fill=P["g"])
        d.rectangle([x0+10,18,x0+12,21],fill=P["ink"])
    # micro Fifine blanc (lueur RGB), bras noir pincé à droite qui le ramène devant la place assise
    def micro(d):
        d.rectangle([62,21,63,25],fill=P["nd"])                          # pince sur le bord droit
        d.line([63,21,63,13],fill=P["nd"]); d.line([62,20,62,14],fill=P["gd"])   # montée du bras
        d.line([62,13,39,16],fill=P["nd"]); d.line([62,12,39,15],fill=P["gd"])   # bras qui revient vers le siège
        d.line([38,16,38,18],fill=P["nd"])
        d.rectangle([36,19,39,24],fill=P["white"]); d.point((36,19),fill=P["gl"]); d.point((39,19),fill=P["gl"])  # capsule blanche
        d.line([37,20,37,22],fill=P["pink"]); d.line([38,21,38,23],fill=P["cyan"])    # grille RGB
        d.line([36,25,39,25],fill=P["gl"])          # support anti-choc
    d.rectangle([0,22,63,33],fill=P["navy"],outline=P["nd"])         # plateau noir
    d.line([1,23,62,23],fill=P["ink"])
    d.rectangle([12,24,46,31],fill=P["nd"])                           # tapis topographique
    for pts in (((13,26),(20,25),(28,27),(36,25),(45,26)),((13,29),(22,28),(30,30),(40,28),(45,29))):
        d.line(pts,fill=P["gd"])
    d.rectangle([22,26,38,27],fill=P["gd"]); d.point((42,28),fill=P["gl"])  # clavier + souris
    d.arc([1,23,10,32],200,340,fill=P["gl"],width=1); d.rectangle([2,28,3,30],fill=P["gl"]); d.rectangle([8,28,9,30],fill=P["gl"])  # casque
    d.rectangle([0,34,63,37],fill=P["nd"])                            # face avant
    for x in (1,61): d.rectangle([x,38,x+1,47],fill=P["nd"])          # pieds
    micro(d)
    return im
def tower():
    im=img(12,22); d=ImageDraw.Draw(im); d.rectangle([0,0,11,21],fill=P["navy"],outline=P["nd"])
    d.line([1,1,10,1],fill=P["ink"]); d.point((9,4),fill=P["cyan"]); d.line([3,8,8,8],fill=P["ink"]); d.line([3,10,8,10],fill=P["ink"])
    return im
def chair():  # vue de dos : noir et blanc + sweat sur le dossier
    im=img(20,28); d=ImageDraw.Draw(im)
    d.rounded_rectangle([3,0,16,15],radius=3,fill=P["navy"],outline=P["nd"])
    d.line([6,2,6,13],fill=P["white"]); d.line([13,2,13,13],fill=P["white"])
    d.rectangle([2,0,17,5],fill=P["g"],outline=P["gd"]); d.line([4,6,4,9],fill=P["g"]); d.line([15,6,15,9],fill=P["g"])  # sweat
    d.rectangle([1,15,18,19],fill=P["nd"],outline=P["nd"]); d.line([2,16,17,16],fill=P["white"])  # assise
    d.line([9,20,9,23],fill=P["nd"]); d.line([3,25,16,25],fill=P["nd"])
    for x in (2,9,16): d.point((x,26),fill=P["ink"])
    return im
def bubble(frame):  # bulle « ! », 2 images (rebond de 1 px)
    im=img(12,14); d=ImageDraw.Draw(im); y=frame
    d.rounded_rectangle([0,y,11,y+10],radius=3,fill=P["white"],outline=P["ink"]); d.polygon([(4,y+10),(7,y+10),(5,y+12)],fill=P["white"])
    d.line([5,y+2,6,y+2],fill=P["red"]); d.line([5,y+3,6,y+3],fill=P["red"]); d.line([5,y+4,6,y+4],fill=P["red"]); d.line([5,y+5,6,y+5],fill=P["red"]); d.line([5,y+7,6,y+7],fill=P["red"])
    return im
def commode_tv():  # 64x52
    im=img(64,52); d=ImageDraw.Draw(im)
    d.rectangle([4,0,59,27],fill=P["nd"],outline=P["ink"]); d.rectangle([6,2,57,24],fill=P["navy"])
    d.line([40,4,52,16],fill=P["ink"]); d.line([44,4,54,14],fill=P["ink"])   # reflet
    d.rectangle([28,28,35,30],fill=P["nd"])
    d.rectangle([0,30,63,51],fill=P["white"],outline=P["ink"]); d.line([1,31,62,31],fill=P["gl"])  # commode blanche
    for x in (1,22,43):
        for y in (34,43): d.rectangle([x+1,y,x+19,y+7],outline=P["gl"]); d.line([x+8,y+3,x+12,y+3],fill=P["g"])
    return im
def union_jack():
    im=img(16,11); d=ImageDraw.Draw(im); d.rectangle([0,0,15,10],fill=P["bd"])
    d.rectangle([1,1,14,9],fill=P["blue"]); d.line([1,1,14,9],fill=P["white"]); d.line([1,9,14,1],fill=P["white"])
    d.line([1,5,14,5],fill=P["white"],width=3); d.line([7,1,7,9],fill=P["white"]); d.line([8,1,8,9],fill=P["white"])
    d.line([1,5,14,5],fill=P["red"]); d.line([7,1,7,9],fill=P["red"]); d.line([8,1,8,9],fill=P["red"])
    return im
def door():
    im=img(30,44); d=ImageDraw.Draw(im); d.rectangle([0,0,29,43],fill=P["gl"],outline=P["ink"])
    d.rectangle([3,3,26,43],fill=P["white"],outline=P["g"]); d.rectangle([6,7,23,20],outline=P["gl"]); d.rectangle([6,24,23,39],outline=P["gl"])
    d.rectangle([22,24,24,25],fill=P["gd"]); return im
def mat():
    im=img(26,10); d=ImageDraw.Draw(im); d.rectangle([0,0,25,9],fill=P["wm"],outline=P["bd"])
    for x in range(3,24,3): d.line([x,2,x,7],fill=P["beam"]); return im
# --- mur droit : dos collé au mur, ouverts vers la gauche (vue 3/4 de profil) ---
SH=P["nd"]+(70,)
def caisson(w,h,col,shade,inner,boards):
    """Meuble contre le mur droit : panneau du fond à droite, planches horizontales,
    cases ouvertes à gauche, face d'extrémité (sud) visible en bas."""
    im=img(w,h); d=ImageDraw.Draw(im)
    d.rectangle([0,0,w-4,h-6],fill=inner)                       # intérieur des cases
    d.rectangle([w-4,0,w-1,h-1],fill=col); d.line([w-4,0,w-4,h-6],fill=shade)   # fond contre le mur
    d.rectangle([0,0,w-1,2],fill=col); d.line([0,3,w-4,3],fill=shade)            # extrémité nord (dessus)
    for y in boards:                                              # planches
        d.rectangle([0,y,w-4,y+1],fill=col); d.line([0,y+2,w-4,y+2],fill=shade)
    d.rectangle([0,h-6,w-1,h-1],fill=col); d.line([0,h-1,w-1,h-1],fill=shade)   # face sud visible
    d.line([0,h-6,w-1,h-6],fill=P["white"] if col!=P["white"] else P["gl"])
    d.line([0,0,0,h-1],fill=shade)                                # tranche avant (côté pièce)
    return im,d
def books(d,x,y,n,cols):  # tranches de mangas vues de profil
    for i in range(n): d.line([x,y+i,x+6,y+i],fill=P[cols[i%len(cols)]])
def etagere():  # 16x42, étagère blanche : 3 cases, déco simple et lisible (fond sombre pour détacher)
    im,d=caisson(16,42,P["white"],P["gl"],P["gd"],[13,25])
    d.rectangle([2,-1,7,2],fill=P["turq"],outline=P["white"])             # dessus : cadre photo
    # case 1 : grosse peluche violette (masque) + cadre photo noir
    d.ellipse([0,5,6,11],fill=(104,56,108),outline=P["nd"]); d.rectangle([2,9,4,10],fill=P["orange"]); d.point((2,7),fill=P["nd"]); d.point((4,7),fill=P["nd"]); d.line([2,9,4,9],fill=P["red"])
    d.rectangle([8,6,11,11],fill=P["nd"]); d.rectangle([9,7,10,9],fill=P["wl"])
    # case 2 : rangée de mangas blancs + plante qui retombe vers la pièce
    # case 2 : une simple plante verte tombante (pot blanc, feuillage qui déborde et pend)
    d.rectangle([5,20,10,24],fill=P["bd"],outline=P["nd"]); d.line([6,21,6,23],fill=P["beam"])   # pot brun foncé
    d.ellipse([2,15,11,21],fill=P["green"],outline=P["green_d"])         # feuillage
    d.point((5,17),fill=(158,228,106)); d.point((8,16),fill=(158,228,106))
    for x0,l in ((2,10),(4,7),(0,12)):                                    # tiges qui retombent
        d.line([x0+1,20,x0,20+l],fill=P["green_d"])
        for k in range(2,l,3): d.point((x0,20+k),fill=P["green"]); d.point((x0-1 if x0>0 else x0+1,20+k+1),fill=P["green"])
    # case 3 : statue beige + paire de bottes
    d.rectangle([1,30,4,35],fill=P["wl"],outline=P["wm"]); d.rectangle([2,29,3,29],fill=P["wl"])
    d.rectangle([7,31,11,35],fill=P["beam"],outline=P["bd"]); d.line([7,33,11,33],fill=P["bd"])
    return im
def basket(d,x,y,body,accent,sole,edge):  # basket de profil 6x4, bout arrondi vers la gauche
    d.line([x+3,y,x+5,y],fill=P[edge])                                # haut de la tige
    d.line([x+1,y+1,x+5,y+1],fill=P[body]); d.point((x+3,y+1),fill=P[accent])   # tige + lacet
    d.line([x+1,y+2,x+5,y+2],fill=P[body]); d.point((x,y+2),fill=P[edge]); d.point((x+4,y+2),fill=P[accent])  # logo
    d.line([x,y+3,x+5,y+3],fill=P[sole])                              # semelle
def chaussures():  # 16x24 : figurines dessus, 2 étagères de baskets sur fond ombré
    im,d=caisson(16,24,P["white"],P["gl"],P["gd"],[10])
    d.rectangle([0,10,11,11],fill=P["gl"]); d.line([0,12,11,12],fill=P["g"])  # planche grise claire (détache les semelles)
    d.ellipse([1,0,5,4],fill=P["blue"],outline=P["nd"]); d.ellipse([2,-1,4,1],fill=P["wl"]); d.point((3,3),fill=P["red"]); d.ellipse([7,0,11,4],fill=P["wm"],outline=P["bd"]); d.point((8,2),fill=P["nd"]); d.point((10,2),fill=P["nd"])   # peluches (ours + peluche marron)
    basket(d,0,6,"blue","turq","turq","blue")      # Shox bleu électrique (semelle à colonnes bleues)
    basket(d,6,6,"bd","g","white","bd")            # New Balance 530 marron, détails gris, semelle blanche
    basket(d,0,14,"nd","ink","ink","nd")           # Gazelle full noir
    basket(d,6,14,"white","gl","white","gl")       # Air Force 1 blanche
    return im
def cintre(d,x,y,col,kind):  # vêtement sur cintre ; épaules contre la tringle (à droite), bas vers la pièce
    d.rectangle([x,y+1,x+10,y+4],fill=P[col]); d.line([x,y+4,x+10,y+4],fill=P["nd"])     # corps du vêtement
    d.line([x-1,y+2,x-1,y+3],fill=P[col])                                               # ourlet
    d.line([x+11,y,x+11,y+4],fill=P["white"]); d.point((x+12,y+2),fill=P["gd"])          # cintre + crochet
    if kind=="chemise": d.line([x+9,y+2,x+10,y+3],fill=P["g"])                           # col
    if kind=="costume": d.line([x+8,y+2,x+10,y+2],fill=P["white"]); d.point((x+9,y+3),fill=P["red"])  # chemise + cravate
    if kind=="veste": d.line([x+3,y+2,x+8,y+2],fill=P["ink"] if col!="navy" else P["gd"])  # pli / boutonnage
def dressing():  # 24x44 : penderie (tringle + cintres) + étagères pliées, boîtes dessus
    im,d=caisson(24,44,P["wood"],P["wm"],P["bd"],[30])
    d.rectangle([2,0,8,3],fill=P["white"],outline=P["g"]); d.rectangle([11,0,17,3],fill=P["wm"],outline=P["bd"])   # boîtes
    d.line([18,5,18,29],fill=P["gl"])                                       # tringle
    for i,(c,k) in enumerate((("navy","costume"),("white","chemise"),("g","veste"),("beige","veste"),("gl","chemise"))):
        cintre(d,6,5+i*5,c,k)
    for x0,cols in ((2,("navy","gl")),(11,("white","beige"))):             # vêtements pliés
        for j,c in enumerate(cols): d.rectangle([x0,33+j*3,x0+7,34+j*3],fill=P[c]); d.line([x0,35+j*3,x0+7,35+j*3],fill=P["bd"])
    return im
# --- mur gauche ---
def radiateur():
    im=img(8,28); d=ImageDraw.Draw(im); d.rectangle([0,0,7,27],fill=P["white"],outline=P["ink"])
    for y in range(3,26,3): d.line([1,y,6,y],fill=P["gl"]); return im
def clim():
    im=img(14,16); d=ImageDraw.Draw(im); d.rectangle([0,0,13,15],fill=P["white"],outline=P["ink"])
    d.line([1,4,12,4],fill=P["gl"])
    for y in range(7,14,2): d.line([2,y,11,y],fill=P["g"])
    d.point((11,2),fill=P["cyan"]); return im
def lucarne():  # fenêtre encastrée à plat dans le mur gauche (8x36)
    im=img(8,36); d=ImageDraw.Draw(im)
    d.rectangle([0,0,7,35],fill=P["beam"],outline=P["bd"])           # cadre bois (teinte poutre)
    for y in range(2,34):                                             # vitre : bleu ciel clair -> blanc -> jaune doux
        c=P["gl"] if y<10 else P["white"] if y<22 else P["sun"]
        d.line([2,y,5,y],fill=c)
    d.line([1,17,6,17],fill=P["bd"]); d.line([1,18,6,18],fill=P["beam"])   # croisillon horizontal
    d.line([2,12,5,6],fill=P["white"]); d.line([2,29,5,23],fill=P["white"])  # reflets en diagonale
    return im

S=dict(_=None,lit=bed(),chevet=chevet(),etagere_basse=etagere_basse(),tapis=rug(),bureau=desk(),tour=tower(),chaise=chair(),commode_tv=commode_tv(),cadre_uk=union_jack(),
  porte=door(),paillasson=mat(),etagere=etagere(),meuble_chaussures=chaussures(),dressing=dressing(),
  radiateur=radiateur(),lucarne=lucarne())
S.pop("_")
for k,v in S.items(): save(v,k)
bs=img(24,14); bs.paste(bubble(0),(0,0)); bs.paste(bubble(1),(12,0)); save(bs,"bulle_exclamation")

# ---------- CALQUES DU JEU (Phaser) + APERÇU ----------
# decor_sous  : poutre oblique, rayon de soleil, ombres portées (posé SOUS les meubles)
# decor_cadre : bordures sombres des murs gauche/droit/bas + lucarne (posé PAR-DESSUS tout)
sous=img(W,H); d=ImageDraw.Draw(sous)
d.line([(100,4),(8,30)],fill=P["beam"],width=5); d.line([(100,8),(8,34)],fill=P["bd"],width=1); d.line([(100,2),(8,28)],fill=P["wood"],width=1)  # poutre oblique
# rayon de soleil : 4 carreaux (croisillons) projetés depuis la lucarne
def lerp(a,b,t): return (a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t)
A,B,Cq,D=(8,62),(8,94),(88,150),(88,110)
sun=img(W,H); sd=ImageDraw.Draw(sun)
for (u0,u1) in ((0,.47),(.53,1)):
    for (v0,v1) in ((0,.46),(.54,1)):
        def pt(u,v): return lerp(lerp(A,D,u),lerp(B,Cq,u),v)
        sd.polygon([pt(u0,v0),pt(u1,v0),pt(u1,v1),pt(u0,v1)],fill=P["sun"]+(85,))
sous=Image.alpha_composite(sous,sun)
shadow=img(W,H); sh=ImageDraw.Draw(shadow); S2=P["nd"]+(60,)
for r in ((68,114,69,166),(84,154,85,167),(178,157,179,167),(22,166,68,167),(100,70,164,71),(164,50,165,70),(14,70,17,71),(75,70,78,71),
          (35,79,54,80),(82,66,94,67),(94,44,95,66),
          (198,59,199,99),(198,101,199,123),(190,125,191,167),(200,100,215,100)):
    sh.rectangle(r,fill=S2)
sous=Image.alpha_composite(sous,shadow)
cadre=img(W,H); d=ImageDraw.Draw(cadre)
for x0 in (0,W-8): d.rectangle([x0,0,x0+7,H-1],fill=P["nd"])
d.rectangle([0,H-8,W-1,H-1],fill=P["nd"])
for c,o in ((P["ink"],0),(P["gd"],1)):
    d.line([7-o,0,7-o,H-8+o],fill=c); d.line([W-8+o,0,W-8+o,H-8+o],fill=c); d.line([7-o,H-8+o,W-8+o,H-8+o],fill=c)
cadre.alpha_composite(S["lucarne"],(0,60))
save(sous,"decor_sous"); save(cadre,"decor_cadre")

# Placement des meubles (x, y en pixels, coin haut-gauche) : mêmes valeurs dans src/scenes/Chambre.js
PLACEMENT=[("cadre_uk",138,6),("commode_tv",100,18),("porte",182,4),("paillasson",184,48),
  ("bureau",14,22),("tour",82,44),("tapis",60,124),("radiateur",8,136),("lit",22,112),("chevet",70,152),
  ("etagere_basse",150,148),("etagere",200,58),("meuble_chaussures",200,100),("dressing",192,124),("chaise",34,52)]
room=Image.new("RGBA",(W,H),P["nd"]+(255,))
for x in range(14):
    room.paste(wt,(x*T,0)); room.paste(wm_,(x*T,T)); room.paste(wb,(x*T,2*T))
    for y in range(3,11): room.paste(fa if (x+y)%3 else fb,(x*T,y*T))
room=Image.alpha_composite(room,sous)
for name,x,y in PLACEMENT: room.alpha_composite(S[name],(x,y))
room.alpha_composite(bubble(0),(36,6))
room=Image.alpha_composite(room,cadre)
os.makedirs(OUT,exist_ok=True)
ts.save(f"{OUT}/tileset-chambre.png")
room.resize((W*4,H*4),Image.NEAREST).save(f"{OUT}/apercu-chambre-x4.png")
print("ok")

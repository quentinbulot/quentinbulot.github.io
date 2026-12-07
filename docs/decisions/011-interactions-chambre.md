# 011 — Chambre vivante : télé, dressing, bulles des objets, émote JoJo
**Date :** 2026-12-07 · **Statut :** validé (demande de quentin, tout d'une traite) · **Complète :** 006, 007

## Décision
- **Profondeur** des meubles = BAS de leur trace au sol (`chambre-plan.js`), plus le haut. Colonne de droite (étagère, chaussures, dressing) bloquée d'un seul tenant.
- **Télé** : l'opening de JoJo partie 2 joue DANS l'écran (vidéo Phaser 52×24, `public/assets/video/`, chemin dans `src/systems/medias.js`). La nuit, halo ADD en 4 paliers teinté par l'image. La musique s'efface pendant la vidéo ; le son de la vidéo suit le bouton haut-parleur.
- **Dressing** (refait le 7 déc 4h) : 5 tenues (Classique, Veste à carreaux, Chemise jaune, Tenue Diable, Pull de Noël), chacune avec SES fichiers : planche 48×96 et portrait 72×72 (`public/assets/sprites/perso/tenues/`, convertis depuis les images de quentin par `docs/design/outils/convertir-tenues.py`). Plus de palette-swap. Une seule source (`tenues.js` + localStorage) pour la chambre, l'émote, le menu, la fenêtre Moi, la messagerie et le portrait des dialogues.
- **Bulles** façon Pokémon (sans portrait) pour 9 objets, textes dans `content/objets.json`.
- **Émote JoJo-dachi** : séquence J O J O (1,8 s max entre deux touches), planche convertie en vrai pixel art 4 × 32×24 (`gen-pose-jojo.py`), ゴゴゴ pixel + aura en paliers. Pas d'émote d'inactivité.

## Pourquoi
- Le tri sur le haut des meubles dessinait le perso PAR-DESSUS les meubles hauts quand il marchait à côté, et sur le meuble Dragon Ball quand il était derrière : « il monte dessus ».
- Fichiers par tenue (7 déc 4h) : quentin a fourni ses propres tenues et portraits ; le palette-swap ne pouvait pas changer la coupe, les accessoires ni le portrait.

## Conséquences
- Planches de quentin gardées à leur taille d'origine (~21×30 px, demande du 7 déc midi : « adapte juste leur taille ») : toutes les planches passent en cases 24×32 (72×128), Classique (16×24) y est recopiée telle quelle. Ces tenues font donc ~30 px de haut contre 24 pour Classique. Pieds et collision au même endroit (PIEDS dx 7 dy 27, CADRE dans chambre-plan.js).
- La pose JoJo-dachi n'existe qu'en Classique : les autres tenues gardent leur image de face pendant l'émote (aura + ゴゴゴ).
- Anciennes tenues (JoJo, Streetwear, Techwear, palette-swap) supprimées ; une valeur retenue d'une ancienne tenue redevient Classique.
- L'opening de JoJo et la musique Fleatopia sont sous droits : risque assumé par quentin (site public).

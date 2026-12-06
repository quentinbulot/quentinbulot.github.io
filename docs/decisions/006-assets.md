# 006 — Assets : chambre sur mesure + packs gratuits
**Date :** 2026-12-06 · **Statut :** validé

## Décision
- **Chambre :** tuiles et meubles dessinés sur mesure (16×16, palette Endesga 32), d'après mes photos. Générés par `docs/design/outils/gen-tuiles-chambre.py` → `public/assets/tilesets/` + `public/assets/sprites/chambre/` (16 sprites, dont la bulle « ! » en 2 images).
- **Police :** ~~Pixeloid~~ → **Pixelify Sans** (SIL OFL 1.1, accents FR, Google Fonts). Mis à jour le 6 déc : Pixeloid n'était pas téléchargeable gratuitement pour quentin.
- **UI de l'OS / sons :** Kenney Pixel UI Pack et UI Audio (CC0).
- **En attente :** CV PDF (`public/cv/`) et 1 capture par projet (`public/assets/projets/<id>.png`).

## Pourquoi
- LimeZu Modern Interiors gratuit = usage privé seulement : interdit sur un site public. La version complète est payante (contrainte 100 % gratuit).
- Aucun pack n'a mes meubles ni mes couleurs : le sur-mesure reproduit fidèlement ma chambre.

## Conséquences
- Remplace la ligne « pack modulaire type LimeZu » de 002.
- Meubles du mur droit dessinés de profil (dos au mur, ouverts vers la pièce).
- Chaque meuble est un sprite séparé → collisions simples dans Phaser.

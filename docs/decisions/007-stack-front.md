# 007 — Stack front : Phaser 4 + Vite 8
**Date :** 2026-12-06 · **Statut :** validé

## Décision
- **Moteur :** Phaser 4 (4.2.x) au lieu de Phaser 3.
- **Outil de build :** Vite 8 (Node 20.19+ requis). `base: './'` pour GitHub Pages.
- **Rendu :** 224×176 px (14×11 tuiles de 16), `zoom: 3`, `pixelArt: true`.

## Pourquoi
- Phaser 4 est stable depuis avril 2026 ; le site officiel le conseille pour tout nouveau projet.
- Pour nous (images, sprites, tilemaps), l'API reste presque identique à Phaser 3.
- Inconvénient : la plupart des tutos en ligne sont écrits pour Phaser 3.

## Conséquences
- Remplace « Phaser 3 » dans 01-CADRAGE et le README.
- Le décor de l'aperçu (poutre, soleil, ombres / bordures, lucarne) est exporté par le script en 2 calques : `decor_sous.png` et `decor_cadre.png`.

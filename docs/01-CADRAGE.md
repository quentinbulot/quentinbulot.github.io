# Cadrage — E-portfolio pixel art

## L'idée
Un e-portfolio jouable : le visiteur se réveille dans ma chambre en pixel art (vue de dessus) et allume mon PC.
Le PC ouvre un OS (HTML/CSS par-dessus le jeu) qui contient tout le portfolio : accueil, projets, moi + CV, compétences, contact (voir decisions/003).

## Pour qui
- **Cible principale :** recruteurs / maîtres de stage pour mon stage de 2e année en développement, à Caen, à partir d'avril.
- **Positionnement :** profil back-end (API Express qui fait marcher le site, code publié sur GitHub). L'alternance est seulement mentionnée (voir decisions/004). L'ambition data/IA (école d'ingé) est citée comme objectif d'études.
- Aussi : enseignants du BUT MMI, camarades.

## Objectifs
1. Montrer mes projets de façon mémorable.
2. Prouver que je sais développer, côté back-end compris (le site est lui-même un projet, avec sa propre API).
3. Rester utilisable par quelqu'un de pressé : contenu en 1 clic (« Ouvrir le PC »), OS accessible au clavier, au lecteur d'écran et sur mobile (008).

## Contraintes
- Projet perso, en parallèle des cours. MVP avant avril = chambre + OS.
- Hébergement gratuit : front statique sur GitHub Pages, API Node/Express sur Render (offre gratuite).
- L'API gratuite dort après 15 min (réveil ~1 min) : le site doit marcher sans elle (repli sur `content/`).
- Doit marcher sur ordinateur (clavier/souris) et téléphone (tactile).

## Stack (validée, 007)
- Front : JavaScript + Phaser 4, Vite 8, Tiled (decisions/007). OS en HTML/CSS/JS par-dessus le canvas.
- Back : Node.js + Express dans `server/`.

## Questions ouvertes
- [x] Quel univers ? → village côtier normand, départ dans ma chambre (001, 003)
- [x] Quels projets montrer ? → 5 fiches dans `content/projets/` (portfolio, site cinéma, IA, Atelier du Chêne, charte MMI)
- [x] Assets : pack modulaire + sprites perso (002)
- [x] Un PNJ guide ? → remplacé par la messagerie d'accueil de l'OS (003)

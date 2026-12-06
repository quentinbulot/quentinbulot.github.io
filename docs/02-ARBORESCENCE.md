# Arborescence — v1 (validée le 2026-12-05)

## A. Arborescence du site (ce que voit le visiteur)
```
Chambre (accueil + calque : Commencer · Ouvrir le PC)
├── PC → OS ............ MVP (tout le contenu est ici)
│   ├── Messagerie ..... message d'accueil (remplace le PNJ guide)
│   ├── Projets/ ....... 1 dossier = 1 projet
│   ├── Moi/ ........... à propos + CV
│   ├── Compétences
│   └── Contact
├── Objets déco ........ répliques, clins d'œil (HK, DB, Union Jack…)
└── Porte → RDC ........ BONUS : 2 bergers blancs suisses, parents, sœur
    └── Village ........ BONUS : balade, renvoie au même contenu
```
Détail et raisons : `decisions/003-arborescence-os.md`.

## B. Arborescence des fichiers (le code)
Voir la structure réelle du dossier `portfolio/` (README.md à la racine). Ajouts : `src/os/` (interface PC), `server/` (API Express, validée : decisions/004), `docs/decisions|idees|design`.

## Principe clé
Le texte (content/) est séparé du code (src/) : ajouter un projet = modifier un fichier de contenu, sans toucher au jeu ni à l'OS.

## Décidé
- [x] Contenu : dans l'OS du PC, pas dans les lieux du village.
- [x] Écran titre : pas d'écran séparé, un calque sur la chambre.
- [x] Noms et nombre de lieux : chambre (MVP), RDC + village (bonus).
- [x] Cible : stage dev 2e année, profil back-end (decisions/004).
- [x] Hébergement : front sur GitHub Pages, API Express sur Render (decisions/004).

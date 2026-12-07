# Roadmap
Une case ≈ une conversation dans le projet. MVP avant avril = chambre + OS (decisions/003).

## Phase 0 — Cadrage (sans code)
- [x] Choisir l'univers et la direction artistique
- [x] Valider l'arborescence du site (02-ARBORESCENCE, partie A)
- [x] Trancher la cible et l'hébergement (decisions/004)
- [x] Écrire les textes : à propos, compétences, fiches projets (content/ + docs/textes/)
- [x] Choisir les assets (chambre sur mesure, captures, CV — decisions/006)

## Phase 1 — Prototype : la chambre
- [x] Installer Vite + Phaser, afficher la chambre (007)
- [x] Un personnage qui se déplace (+ collisions, profondeur)
- [x] Interagir avec le PC → ouvrir l'OS (dialogue + avatar, assise, zoom, OS plein page provisoire)

## Phase 2 — L'OS (le contenu)
- [x] Bureau et fenêtres : messagerie d'accueil, Projets, Moi + CV, Compétences, Contact
- [x] Contenu lu depuis `content/` (JSON) — fait avec les fenêtres le 6 déc
- [x] Calque d'accueil : Commencer · Ouvrir le PC (pas de version classique : 008)

## Phase 3 — API back-end
- [x] API Express (`server/`) : projets, contact (Resend pour les mails, formulaire Contact relié)
- [x] ~~Terminal `>_` et moniteur serveur dans l'OS~~ : abandonné, pas utile aux visiteurs (009)
- [x] Repli sur `content/` si l'API dort + ping de réveil dès l'ouverture de la page (src/systems/api.js)
- [x] Espace admin : connexion + ajout de projets (Neon PostgreSQL : 010 ; page admin.html, export `npm run db:exporter`)

## Phase 4 — Finitions & publication (avant avril)
- [x] Personnage animé (4 directions), sons (8 bits faits maison, coupés par défaut, bouton + touche M), police pixel (Pixelify Sans) : fait le 6 déc
- [x] Contrôles tactiles : croix + bouton A pixel art, façon 3DS en portrait (jeu en haut, manette dessous), cachée dans l'OS : fait le 6 déc
- [x] OS accessible (008) : OS modal (inert), focus des fenêtres + Échap, textes pour lecteur d'écran, cibles ≥ 24 px sur téléphone, contrastes AA (audit axe sans erreur) : fait le 6 déc
- [x] Vérifier la confidentialité du compte GitHub, publier le code (site cinéma, portfolio) et l'ajouter dans Contact : fait le 6 déc (dépôts quentinbulot.github.io, site-cinema, sportvision)
- [x] Mise en ligne : GitHub Pages (Actions) + API Render, secrets régénérés ; SEO (texte HTML depuis content/, meta + Open Graph + JSON-LD, sitemap/robots) : fait le 7 déc. Search Console à faire par quentin. Domaine payant : non pour l'instant (github.io)

## Bonus (après le MVP)
- [x] Corrections chambre (profondeur des meubles, collisions de la colonne de droite), accueil, fenêtre Moi sans défilement, fenêtre Photo, horloge pixel, musique -30 % : fait le 7 déc
- [x] Dressing : 5 tenues (Classique, Veste à carreaux, Chemise jaune, Diable, Pull de Noël), chacune avec sa planche et son portrait, synchronisées chambre + émote + Moi + messagerie + dialogues (011) : fait le 7 déc
- [x] Interactions des meubles : télé (opening JoJo + lumière de nuit), bulles de 9 objets (content/objets.json), émote JoJo-dachi (J O J O) : fait le 7 déc
- [ ] RDC : mes 2 chiens, ma famille
- [ ] Village : carte Tiled, caméra qui suit le joueur
- [x] Lumière selon l'heure réelle (matin, journée, fin d'après-midi, nuit dès 18 h ; fond de l'OS aussi) + décor selon la saison (Noël…)

# 010 — Base de données : Neon (PostgreSQL)
**Date :** 2026-12-06 · **Statut :** validé · **Complète :** 005

## Décision
- Les projets de l'espace admin sont stockés dans **Neon**, une base PostgreSQL hébergée (offre gratuite, sans carte).
- L'API s'y connecte avec le paquet `pg` ; l'adresse de connexion (`DATABASE_URL`) reste dans `server/.env`.

## Pourquoi
- Render gratuit efface son disque : il faut un stockage extérieur.
- SQL : demandé dans la plupart des offres de stage back-end, et déjà vu en BUT MMI.
- Neon se met en veille mais se réveille en moins d'une seconde (rien à voir avec Render).
- Écartés : MongoDB Atlas M0 (NoSQL, liste d'IP à gérer), commits dans le dépôt GitHub (pas de vraie BDD).

## Conséquences
- `content/projets/` reste le repli quand l'API dort : un script d'export recopie la BDD dedans avant chaque mise en ligne.
- `idees/admin-projets.md` : point « BDD à choisir » réglé.

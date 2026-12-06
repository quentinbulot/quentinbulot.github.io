# 005 — Espace admin pour ajouter des projets
**Date :** 2026-12-06 · **Statut :** validé (réalisation en Phase 3)

## Décision
- Un espace admin réservé à Quentin : connexion, puis ajout / modification / suppression de projets depuis le site, sans toucher au code.
- Discret : aucun lien ni mention visible pour les visiteurs ; la fiche projet dira seulement « espace admin », sans détail.
- 100 % gratuit : base de données hébergée gratuite (MongoDB Atlas M0, Neon…) ou écriture dans le dépôt GitHub. Choix en Phase 3.

## Pourquoi
- Mettre le portfolio à jour facilement au fil des projets.
- Vraie fonctionnalité back-end (authentification, routes protégées, BDD) : renforce le profil visé (004).

## Conséquences
- Complète le principe « ajouter un projet = modifier un fichier de content/ » de 02-ARBORESCENCE : content/ reste le repli quand l'API dort.
- Détail technique et points à régler : `idees/admin-projets.md`.
- Roadmap Phase 3 : ligne « Espace admin » ajoutée.

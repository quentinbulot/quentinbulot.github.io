# 009 — Pas de terminal ni de moniteur serveur dans l'OS
**Date :** 2026-12-06 · **Statut :** validé

## Décision
- On n'ajoute **ni terminal `>_` ni moniteur serveur** dans l'OS (aperçu fait : `docs/design/essais/apercu-terminal-moniteur.png`).
- Le profil back-end se montre par l'API qui fait vraiment marcher le site (projets, contact) et par son code publié sur GitHub.

## Pourquoi
- Pour un visiteur, ça n'apporte rien : il faut savoir s'en servir, et un recruteur pressé ne tapera pas de commandes.
- Les stats du serveur n'intéressent que moi.

## Conséquences
- Annule ce point de 004 et de `idees/backend-api.md`. 01-CADRAGE mis à jour.
- Le réveil de Render reste géré : ping dès la chambre + repli sur `content/` (tâche suivante de la roadmap).

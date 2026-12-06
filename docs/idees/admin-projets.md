# Idée — Espace admin pour ajouter des projets
**Statut :** validé → voir `decisions/005-espace-admin.md`

## Besoin
Me connecter sur le site (moi seul) pour ajouter, modifier ou supprimer un projet, sans toucher au code.

## Piste
- Route de connexion dans l'API Express (mot de passe hashé, session ou jeton JWT).
- Routes protégées : POST / PUT / DELETE /projets.
- Une app « Admin » dans l'OS, visible seulement une fois connecté (ou commande `login` dans le terminal `>_`).

## ⚠️ Points à régler
- ~~BDD à choisir~~ → Neon (PostgreSQL), voir `decisions/010-bdd-neon.md`.
- Repli `content/` quand l'API dort : les projets ajoutés en ligne doivent aussi y être (export ou synchro).
- Sécurité : un seul compte, mot de passe hors du code (variable d'environnement), limiter les tentatives.

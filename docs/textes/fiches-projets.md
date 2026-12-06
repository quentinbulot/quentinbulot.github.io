# Fiches projets — textes validés (brouillon de travail, 6 déc)
Structure : titre, accroche, « Ce que j'ai fait » (3 puces max), Langages, Outils, Lien, Visuel.
Ordre : 1 Portfolio pixel · 2 Site cinéma · 3 IA · 4 L'Atelier du Chêne · 5 SportVision · 6 Charte MMI

## Ce portfolio (à mettre à jour au fil de la roadmap ; Phaser 4 validé, 007)
*Un portfolio jouable en pixel art : on se réveille dans ma chambre, on allume mon PC, et tout mon travail est dans son OS.*
- Développé le jeu et l'OS en JavaScript avec Phaser 4 et Vite
- Créé une API REST Node/Express qui sert les projets, avec repli sur des fichiers JSON si le serveur dort (en cours, Phase 3)
- Rendu l'OS accessible : clavier, lecteur d'écran, mobile
- Travaillé avec Claude (IA) comme binôme : cadrage, relecture et conseils, le code et les choix restant les miens
Langages : JavaScript · HTML/CSS — Outils : Phaser 4 · Vite · Node.js · Express · Claude — Lien : code source GitHub

## Site cinéma
*Un site de cinéma relié à une base de données, conçu et codé seul de A à Z.*
- Conçu la base de données MySQL (films, séances, utilisateurs)
- Affiché films et horaires avec une pagination côté serveur
- Codé la connexion par session et un espace connecté pour modifier ou supprimer les données
Langages : PHP · SQL · HTML/CSS — Outils : MySQL — Lien : code source GitHub (à publier)

## IA de reconnaissance d'image
*Une IA qui analyse une photo et donne la probabilité qu'elle montre un visage d'homme, un visage de femme ou un objet.*
- Entraîné un modèle de classification d'images à partir d'une banque d'images téléchargée
- Amélioré l'apprentissage par augmentation de données (images tirées au hasard et modifiées à chaque passage)
- Déployé le modèle en ligne avec une page de test sur Hugging Face
Langages : Python — Outils : TensorFlow · Hugging Face — Lien : https://huggingface.co/spaces/nao2434/mon-ia-vision (mention : la démo peut prendre ~30 s à se réveiller)

## L'Atelier du Chêne
*Site vitrine responsive pour une menuiserie artisanale (client fictif).*
- Conçu l'arborescence et l'interface (accueil, équipe, réalisations, tarifs, partenaires, contact)
- Intégré un site responsive, du mobile à l'ordinateur
- Factorisé l'en-tête et le pied de page en composants PHP (includes) réutilisés sur chaque page
Langages : HTML · CSS · PHP — Lien : https://quentinbulot-portfolio.vercel.app/site-art/accueil.html

## SportVision
*Un blog WordPress sur les nouvelles technologies du sport, avec un espace abonnés premium.*
- Construit le site sous WordPress et Elementor : accueil, articles, planning des thèmes de l'année, À propos
- Mis en place la connexion et un abonnement payant qui débloque des articles premium
- Créé une page d'erreur 404 personnalisée
Langages : HTML/CSS · PHP — Outils : WordPress · Elementor — Lien : aucun (plus en ligne ?)

## Charte graphique MMI
*Proposition d'identité visuelle pour la formation MMI : logo, typographies, couleurs et déclinaisons.*
- Créé le logo et justifié le choix des couleurs et des typographies
- Défini les règles d'usage et les déclinaisons sur différents supports
Outils : Illustrator · Photoshop — Lien : PDF (https://quentinbulot-portfolio.vercel.app/pdf/charte_graphique.pdf)

> Note (portfolio, ne pas publier) : À mettre à jour au fil de la roadmap : retirer « (en cours) » quand l'API est en ligne, ajouter « espace admin » une fois codé, remplacer portfolio.png (aperçu de la chambre) par une vraie capture du jeu.

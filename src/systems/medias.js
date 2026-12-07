// Chemins des gros médias du jeu, au même endroit (relatifs à public/, base './' de Vite).
// Changer de vidéo ou de planche = changer UNE ligne ici.

// Opening de JoJo's Bizarre Adventure partie 2, réduit pour l'écran de la télé (52×24 px, AAC 128k).
// Source : D:\Quentin\projet-perso\opening-jojo-part2.mp4 (1080p, 47 Mo), réduite par
// docs/design/outils/reduire-video-tele.ps1 (ffmpeg). Chargée seulement au 1er allumage de la télé.
export const VIDEO_TELE = 'assets/video/opening-jojo-part2.mp4';

// Pose « JoJo-dachi » : 4 images de 32×24 (perso centré, tenue Classique).
// (Ancienne pose dessinée, plus affichée depuis le 7 déc 13h : chaque tenue garde son image de face.)
// Source : D:\Quentin\projet-perso\jojo-pose-spritesheet.png, convertie par docs/design/outils/gen-pose-jojo.py
export const PLANCHE_POSE_JOJO = 'assets/sprites/perso/pose-jojo.png';
export const POSE_JOJO = { largeur: 32, hauteur: 24, images: 4 };

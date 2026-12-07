import Phaser from 'phaser';
import Chambre from './scenes/Chambre.js';
import './ui/ui.css'; // Vite injecte ce CSS dans la page
import { reveillerApi } from './systems/api.js';
import { creerBoutonSon } from './ui/bouton-son.js';
import { creerManette, modePortrait } from './ui/manette.js';

// Réveille l'API tout de suite, sans attendre la chambre (Render met ~1 min à démarrer)
reveillerApi();

// La chambre fait 14×11 tuiles de 16 px = 224×176 px « réels »
const LARGEUR = 14 * 16;
const HAUTEUR = 11 * 16;

// Plus grand zoom ENTIER qui tient dans la fenêtre (×4, ×5…).
// Entier = chaque pixel du jeu fait le même nombre de pixels écran → net.
// Exception : téléphone en portrait (façon 3DS) → le jeu prend toute la largeur en haut,
// zoom non entier (×1,6 sur 360 px : sinon ×1, minuscule), la manette dessous (manette.js).
function zoomJeu() {
  const jeu = document.getElementById('jeu');
  if (modePortrait()) {
    // Au plus 60 % de la hauteur : il faut de la place pour la manette
    const z = Math.min(window.innerWidth / LARGEUR, (window.innerHeight * 0.6) / HAUTEUR);
    jeu.style.height = HAUTEUR * z + 'px'; // le jeu se centre dans cette bande, en haut
    return z;
  }
  jeu.style.height = ''; // toute la fenêtre (index.html)
  const z = Math.floor(Math.min(window.innerWidth / LARGEUR, window.innerHeight / HAUTEUR));
  return Math.max(1, z);
}

const config = {
  type: Phaser.AUTO,       // WebGL si possible, sinon Canvas
  parent: 'jeu',           // la div de index.html
  width: LARGEUR,
  height: HAUTEUR,
  zoom: zoomJeu(),         // calculé au démarrage
  scale: {
    mode: Phaser.Scale.NONE,               // on gère le zoom nous-mêmes
    autoCenter: Phaser.Scale.CENTER_BOTH,  // centré dans la fenêtre
  },
  pixelArt: true,          // pas de lissage : pixels nets
  roundPixels: true,       // positions arrondies au pixel entier (halo, étincelles)
  physics: {
    default: 'arcade',     // physique simple : des boîtes qui se cognent
    // Boîtes de collision visibles : en dev seulement, avec ?collisions dans l'adresse
    arcade: { debug: import.meta.env.DEV && new URLSearchParams(window.location.search).has('collisions') },
  },
  backgroundColor: '#181425',
  scene: [Chambre],
};

const jeu = new Phaser.Game(config);
if (import.meta.env.DEV) window.__jeu = jeu; // dev seulement : accès au jeu depuis la console / les tests navigateur
// Le bouton son se cale sur le canvas : on attend que Phaser l'ait créé
jeu.events.once('ready', () => {
  // Le canvas n'a pas de texte : on décrit la scène au lecteur d'écran
  jeu.canvas.setAttribute('role', 'img');
  jeu.canvas.setAttribute('aria-label', 'Ma chambre en pixel art. Mon PC est sur le bureau : il contient mes projets.');
  creerBoutonSon(jeu);
  creerManette(jeu); // cachée si l'écran n'est pas tactile
});

// Quand la fenêtre change de taille, on recalcule le zoom
window.addEventListener('resize', () => jeu.scale.setZoom(zoomJeu()));

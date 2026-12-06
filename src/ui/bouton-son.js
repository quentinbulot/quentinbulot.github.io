// Bouton son pixel art, en haut à droite du jeu (et par-dessus l'OS).
// Clic ou touche M : coupe / active le son. Image : public/assets/ui/bouton-son.png
// (docs/design/outils/gen-bouton-son.py) = 2 états côte à côte : coupé | actif.
import { basculerSon, sonActif } from '../systems/sons.js';

const calque = document.getElementById('ui');

export function creerBoutonSon(jeu) {
  const bouton = document.createElement('button');
  bouton.type = 'button';
  bouton.className = 'bouton-son';
  bouton.setAttribute('aria-label', 'Son');
  calque.appendChild(bouton);

  // aria-pressed = le lecteur d'écran annonce « Son, activé / désactivé »
  function maj() {
    bouton.setAttribute('aria-pressed', sonActif());
    bouton.title = sonActif() ? 'Couper le son (M)' : 'Activer le son (M)';
  }

  // Calé sur le coin haut-droit du canvas, à 4 px « jeu » du bord, au zoom courant
  function placer() {
    const r = jeu.canvas.getBoundingClientRect();
    const z = r.width / jeu.scale.width;
    bouton.style.setProperty('--z', z);
    bouton.style.left = r.right - 18 * z + 'px';
    bouton.style.top = r.top + 4 * z + 'px';
  }

  bouton.addEventListener('click', () => { basculerSon(); maj(); });

  // Touche M, sauf quand on écrit dans un champ (formulaire Contact)
  document.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() !== 'm' || e.repeat) return;
    if (e.target.closest('input, textarea, [contenteditable]')) return;
    basculerSon();
    maj();
  });

  // requestAnimationFrame : on attend que Phaser ait recentré le canvas après le redimensionnement
  window.addEventListener('resize', () => requestAnimationFrame(placer));
  maj();
  placer();
}

// Gestionnaire de fenêtres de l'OS : ouvrir, mettre devant, déplacer, réduire, fermer.
// Chaque fenêtre a un onglet dans la barre des tâches.
import { jouer } from '../systems/sons.js';

let bureau, barre;            // .os-ecran (zone des fenêtres) et .os-onglets
const ouvertes = new Map();   // id -> { el, onglet, retour }
let zHaut = 10;               // z-index de la fenêtre au premier plan
let decalage = 0;             // chaque nouvelle fenêtre est un peu décalée (effet « cascade »)

export function initFenetres(zone, onglets) {
  bureau = zone;
  barre = onglets;
}

// Icône de la planche icones.png (6 icônes de 16 px) → position CSS
export const ICONES = ['messagerie', 'projets', 'moi', 'cv', 'competences', 'contact'];
export function styleIcone(nom) {
  return `background-position: ${ICONES.indexOf(nom) * 20}% 0`;
}

// options : { titre, icone, contenu (fonction qui crée l'élément HTML), largeur, hauteur } en px jeu (× --px), silencieux
export function ouvrirFenetre(id, options) {
  if (ouvertes.has(id)) return montrer(id, true); // déjà ouverte : on la ramène devant
  // Le bouton qui ouvre la fenêtre (icône, lien…) : le focus y reviendra à la fermeture
  const retour = document.activeElement;
  if (!options.silencieux) jouer('fenetre-ouvrir');

  const el = document.createElement('section');
  el.className = 'fenetre';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', options.titre);
  el.tabIndex = -1; // focalisable par le code (pas par Tab) : le lecteur d'écran annonce le titre
  el.style.setProperty('--l', options.largeur);
  el.style.setProperty('--h', options.hauteur);
  el.innerHTML = `
    <header class="fenetre-titre">
      <i class="icone-16" style="${styleIcone(options.icone)}"></i>
      <h2>${options.titre}</h2>
      <button class="fenetre-btn" data-action="reduire" type="button" aria-label="Réduire">_</button>
      <button class="fenetre-btn" data-action="fermer" type="button" aria-label="Fermer">x</button>
    </header>
    <div class="fenetre-corps"></div>`;
  el.querySelector('.fenetre-corps').appendChild(options.contenu());
  bureau.appendChild(el);

  // Position de départ : centrée, puis décalée de 16 px jeu à chaque nouvelle fenêtre
  const px = parseFloat(getComputedStyle(el).getPropertyValue('--px'));
  const x = (bureau.clientWidth - el.offsetWidth) / 2 + decalage * px;
  const y = Math.max(8, (bureau.clientHeight - el.offsetHeight) / 2 - 16 * px) + decalage * px;
  placer(el, x, y);
  decalage = (decalage + 16) % 64;

  // Onglet dans la barre des tâches
  const onglet = document.createElement('button');
  onglet.type = 'button';
  onglet.className = 'onglet';
  // Le nom dans un <span> : sur téléphone, on ne voit que l'icône (le nom reste lu)
  onglet.innerHTML = `<i class="icone-16" style="${styleIcone(options.icone)}"></i><span class="onglet-nom">${options.titre}</span>`;
  onglet.addEventListener('click', () => (estDevant(id) ? reduire(id) : montrer(id, true)));
  barre.appendChild(onglet);

  ouvertes.set(id, { el, onglet, retour });
  el.addEventListener('pointerdown', () => montrer(id));
  el.querySelector('[data-action="fermer"]').addEventListener('click', () => {
    jouer('fenetre-fermer'); // ici et pas dans fermerFenetre : Éteindre ferme tout sans bruit
    fermerFenetre(id);
  });
  el.querySelector('[data-action="reduire"]').addEventListener('click', () => reduire(id));
  rendreDeplacable(el, el.querySelector('.fenetre-titre'));
  montrer(id, true);
}

export function fermerFenetre(id) {
  const f = ouvertes.get(id);
  if (!f) return;
  const avaitFocus = f.el.contains(document.activeElement);
  f.el.remove();
  f.onglet.remove();
  ouvertes.delete(id);
  if (avaitFocus) rendreFocus(f.retour);
}

// Échap : ferme la fenêtre de devant. Renvoie false s'il n'y en a pas (os.js éteint alors le PC).
export function fermerDevant() {
  const id = [...ouvertes.keys()].find(estDevant);
  if (!id) return false;
  jouer('fenetre-fermer');
  fermerFenetre(id);
  return true;
}

// Le focus revient d'où on venait ; si ce bouton n'est plus là (fenêtre fermée,
// vue changée), on va à la fenêtre de devant, sinon à la 1re icône du bureau.
function rendreFocus(retour) {
  const devant = [...ouvertes.keys()].find(estDevant);
  if (retour?.isConnected && retour.offsetParent && !retour.closest('[inert]')) retour.focus();
  else if (devant) ouvertes.get(devant).el.focus();
  else bureau.querySelector('.icone-bureau')?.focus();
}

export function fermerToutes() {
  for (const id of [...ouvertes.keys()]) fermerFenetre(id);
  decalage = 0;
}

// focus = true quand on ouvre ou qu'on choisit l'onglet (pas quand on clique dans la fenêtre)
function montrer(id, focus = false) {
  const { el, onglet } = ouvertes.get(id);
  el.hidden = false;
  el.style.zIndex = ++zHaut;
  for (const f of ouvertes.values()) {
    f.onglet.classList.toggle('actif', f.onglet === onglet);
    f.onglet.setAttribute('aria-pressed', f.onglet === onglet); // lu : « Projets, bouton, activé »
  }
  if (focus) el.focus({ preventScroll: true });
}

function reduire(id) {
  const { el, onglet } = ouvertes.get(id);
  const avaitFocus = el.contains(document.activeElement);
  el.hidden = true;
  onglet.classList.remove('actif');
  onglet.setAttribute('aria-pressed', false);
  if (avaitFocus) onglet.focus(); // le focus ne se perd pas : on le pose sur l'onglet
}

export function reduireToutes() {
  for (const id of ouvertes.keys()) reduire(id);
}

function estDevant(id) {
  const { el } = ouvertes.get(id);
  return !el.hidden && Number(el.style.zIndex) === zHaut;
}

// Garde la fenêtre dans l'écran (au moins la barre de titre visible)
function placer(el, x, y) {
  const maxX = bureau.clientWidth - el.offsetWidth;
  const maxY = bureau.clientHeight - el.offsetHeight;
  el.style.left = Math.round(Math.min(Math.max(0, x), Math.max(0, maxX))) + 'px';
  el.style.top = Math.round(Math.min(Math.max(0, y), Math.max(0, maxY))) + 'px';
}

// Glisser la fenêtre par sa barre de titre (souris, stylet ou doigt)
function rendreDeplacable(el, poignee) {
  poignee.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return; // pas quand on clique sur _ ou x
    if (window.matchMedia('(max-width: 700px)').matches) return; // plein écran sur mobile
    const departX = e.clientX - el.offsetLeft;
    const departY = e.clientY - el.offsetTop;
    poignee.setPointerCapture(e.pointerId);
    const bouger = (ev) => placer(el, ev.clientX - departX, ev.clientY - departY);
    const lacher = () => {
      poignee.removeEventListener('pointermove', bouger);
      poignee.removeEventListener('pointerup', lacher);
    };
    poignee.addEventListener('pointermove', bouger);
    poignee.addEventListener('pointerup', lacher);
  });
}

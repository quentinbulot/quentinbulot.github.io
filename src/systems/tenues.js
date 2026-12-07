// La tenue du perso : UNE seule source de vérité pour la chambre (Phaser), l'OS et les dialogues.
// Choisie au dressing, retenue dans localStorage, appliquée partout en même temps (zéro faux raccord).
// Fichiers de chaque tenue : tenues-regles.js.
import { TENUES, lireTenue, trouverTenue } from './tenues-regles.js';

export { TENUES, trouverTenue };
const CLE = 'portfolio-tenue';
let actuelle = lireTenue(localStorage.getItem(CLE));
const abonnes = new Set();

export const tenueActuelle = () => actuelle;

// fn(id) est appelée à chaque changement. Renvoie une fonction pour se désabonner.
export function surChangementTenue(fn) {
  abonnes.add(fn);
  return () => abonnes.delete(fn);
}

export function choisirTenue(id) {
  id = lireTenue(id);
  if (id === actuelle) return;
  actuelle = id;
  localStorage.setItem(CLE, id);
  abonnes.forEach((fn) => fn(id));
  majCss();
}

// ---------- Côté HTML (OS, dialogues) ----------
// Les fichiers de la tenue deviennent des variables CSS posées sur <html> :
// --sprite-perso (perso qui tourne dans Moi, tête de la messagerie) et --portrait-perso (dialogues).
// Adresse ABSOLUE obligatoire : un url() relatif dans une variable CSS se lit depuis la feuille
// qui l'utilise (assets/index-….css une fois le site construit), pas depuis la page → image introuvable en ligne.
const absolue = (chemin) => new URL(chemin, document.baseURI).href;
function majCss() {
  const t = trouverTenue(actuelle);
  const racine = document.documentElement;
  racine.style.setProperty('--sprite-perso', `url("${absolue(t.planche)}")`);
  racine.style.setProperty('--portrait-perso', `url("${absolue(t.portrait)}")`);
  racine.style.setProperty('--tete-x', t.tete.x);
  racine.style.setProperty('--tete-y', t.tete.y);
  racine.dataset.tenue = t.id;
}
majCss();

// Préchargement : les images des autres tenues arrivent en avance → changement instantané
for (const t of TENUES) for (const url of [t.planche, t.portrait]) new Image().src = url;

// Tenues du perso (dressing de la chambre) : données PURES, sans navigateur (testées par npm test).
// Chaque tenue a SES fichiers (plus de palette-swap) :
// - planche : marche 48×96 = 3 colonnes (immobile, pas A, pas B) × 4 lignes (bas, haut, gauche, droite),
//   16×24 par image, comme perso.png ;
// - portrait : 72×72, fond transparent, 1 pixel = 1 pixel jeu (boîte de dialogue).
// Convertis depuis les images de quentin par docs/design/outils/convertir-tenues.py.
// Ajouter une tenue = ajouter ses 2 fichiers + un objet ici (l'ordre = l'ordre du menu).
const DOSSIER = 'assets/sprites/perso/';

export const TENUES = [
  {
    id: 'classique', nom: 'Classique', detail: 'Veste verte, jean',
    planche: DOSSIER + 'perso.png', portrait: DOSSIER + 'tenues/portrait-classique.png',
  },
  {
    id: 'carreaux', nom: 'Veste à carreaux', detail: 'Cravate jaune et noire, casque audio',
    planche: DOSSIER + 'tenues/avatar-tenue-carreaux.png', portrait: DOSSIER + 'tenues/portrait-carreaux.png',
  },
  {
    id: 'jaune', nom: 'Chemise jaune', detail: 'Ouverte sur un t-shirt blanc',
    planche: DOSSIER + 'tenues/avatar-tenue-jaune.png', portrait: DOSSIER + 'tenues/portrait-jaune.png',
  },
  {
    id: 'diable', nom: 'Tenue Diable', detail: 'Costume bordeaux, nœud papillon',
    planche: DOSSIER + 'tenues/avatar-tenue-diable.png', portrait: DOSSIER + 'tenues/portrait-diable.png',
  },
  {
    id: 'noel', nom: 'Pull de Noël', detail: 'Lunettes bois de cerf',
    planche: DOSSIER + 'tenues/avatar-tenue-noel.png', portrait: DOSSIER + 'tenues/portrait-noel.png',
  },
];
export const TENUE_PAR_DEFAUT = 'classique';

// Taille commune : sert à vérifier les fichiers (tests) et à préparer les textures (chambre)
export const PLANCHE = { largeur: 48, hauteur: 96, image: { largeur: 16, hauteur: 24 } };
export const PORTRAIT = { largeur: 72, hauteur: 72 };

export function trouverTenue(id) {
  return TENUES.find((t) => t.id === id) ?? TENUES[0];
}

// Valeur lue dans localStorage → id valide (une ancienne tenue supprimée redevient « classique »)
export function lireTenue(valeur) {
  return TENUES.some((t) => t.id === valeur) ? valeur : TENUE_PAR_DEFAUT;
}

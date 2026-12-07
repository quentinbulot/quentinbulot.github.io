// Tenues du perso (dressing de la chambre) : données PURES, sans navigateur (testées par npm test).
// Chaque tenue a SES fichiers (plus de palette-swap) :
// - planche : marche 72×128 = 3 colonnes (immobile, pas A, pas B) × 4 lignes (bas, haut, gauche, droite),
//   cases de 24×32 (les dessins de quentin gardent leur taille d'origine ~21×30) ;
// - pose : JoJo-dachi (touches J O J O), 4 images de 32×32 (128×32) ;
// - portrait : 72×72, fond transparent, 1 pixel = 1 pixel jeu (boîte de dialogue).
// Convertis depuis les images de quentin par docs/design/outils/convertir-tenues.py.
// Ajouter une tenue = ajouter ses 2 fichiers + un objet ici (l'ordre = l'ordre du menu).
const DOSSIER = 'assets/sprites/perso/';

export const TENUES = [
  {
    id: 'classique', nom: 'Classique', detail: 'Veste verte, jean, lunettes',
    planche: DOSSIER + 'tenues/avatar-tenue-classique.png', portrait: DOSSIER + 'tenues/portrait-classique.png',
    pose: DOSSIER + 'tenues/pose-classique.png',
    tete: { x: 6, y: 3 }, // avatar de la messagerie : carré 14×14 pris ici dans l'image de face
  },
  {
    id: 'carreaux', nom: 'Veste à carreaux', detail: 'Cravate jaune et noire, casque audio',
    planche: DOSSIER + 'tenues/avatar-tenue-carreaux.png', portrait: DOSSIER + 'tenues/portrait-carreaux.png',
    pose: DOSSIER + 'tenues/pose-carreaux.png',
    tete: { x: 5, y: 2 }, // avatar de la messagerie : carré 14×14 pris ici dans l'image de face
  },
  {
    id: 'jaune', nom: 'Chemise jaune', detail: 'Ouverte sur un t-shirt blanc',
    planche: DOSSIER + 'tenues/avatar-tenue-jaune.png', portrait: DOSSIER + 'tenues/portrait-jaune.png',
    pose: DOSSIER + 'tenues/pose-jaune.png',
    tete: { x: 6, y: 2 }, // avatar de la messagerie : carré 14×14 pris ici dans l'image de face
  },
  {
    id: 'diable', nom: 'Tenue Diable', detail: 'Costume bordeaux, nœud papillon',
    planche: DOSSIER + 'tenues/avatar-tenue-diable.png', portrait: DOSSIER + 'tenues/portrait-diable.png',
    pose: DOSSIER + 'tenues/pose-diable.png',
    tete: { x: 5, y: 2 }, // avatar de la messagerie : carré 14×14 pris ici dans l'image de face
  },
  {
    id: 'noel', nom: 'Pull de Noël', detail: 'Lunettes bois de cerf',
    planche: DOSSIER + 'tenues/avatar-tenue-noel.png', portrait: DOSSIER + 'tenues/portrait-noel.png',
    pose: DOSSIER + 'tenues/pose-noel.png',
    tete: { x: 5, y: 2 }, // avatar de la messagerie : carré 14×14 pris ici dans l'image de face
  },
];
export const TENUE_PAR_DEFAUT = 'classique';

// Taille commune : sert à vérifier les fichiers (tests) et à préparer les textures (chambre)
export const PLANCHE = { largeur: 72, hauteur: 128, image: { largeur: 24, hauteur: 32 } };
export const PORTRAIT = { largeur: 72, hauteur: 72 };
export const POSE = { largeur: 128, hauteur: 32, image: { largeur: 32, hauteur: 32 }, images: 4 };

export function trouverTenue(id) {
  return TENUES.find((t) => t.id === id) ?? TENUES[0];
}

// Valeur lue dans localStorage → id valide (une ancienne tenue supprimée redevient « classique »)
export function lireTenue(valeur) {
  return TENUES.some((t) => t.id === valeur) ? valeur : TENUE_PAR_DEFAUT;
}

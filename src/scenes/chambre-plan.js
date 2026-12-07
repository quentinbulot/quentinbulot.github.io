// Plan de la chambre : meubles, boîtes de collision, zones d'interaction. Données PURES (sans Phaser),
// partagées par la scène (Chambre.js) et les tests (tests/chambre-plan.test.js).

// Meubles : [nom du fichier, x, y, pieds] en pixels (coin haut-gauche), comme l'aperçu v4.
// pieds = [dx, dy, largeur, hauteur] : boîte de collision au SOL, relative au meuble.
// Vue 3/4 → on ne bloque que le bas du meuble (sa trace au sol), pas le haut dessiné.
// Pas de pieds = on peut marcher dessus (tapis, paillasson) ou c'est dans le mur.
// L'ordre compte : chaque image est dessinée par-dessus les précédentes.
// 7 déc : la colonne de droite (étagère, meuble à chaussures, dressing) bloque toute sa hauteur
// au sol, d'un seul tenant (y 58 → 168), sans fente où glisser les pieds du perso.
export const MEUBLES = [
  ['cadre_uk', 138, 6],
  ['commode_tv', 100, 18, [0, 30, 64, 22]],
  ['porte', 182, 4],
  ['paillasson', 184, 48],
  ['bureau', 14, 22, [0, 24, 64, 24]],
  ['tour', 82, 44, [0, 12, 12, 10]],
  ['tapis', 60, 124],
  ['radiateur', 8, 136, [0, 0, 8, 28]],
  ['lit', 22, 112, [0, 2, 46, 54]],
  ['chevet', 70, 152, [0, 4, 14, 12]],
  ['etagere_basse', 150, 148, [0, 6, 28, 14]],
  ['etagere', 200, 58, [0, 0, 16, 42]],
  ['meuble_chaussures', 200, 100, [0, 0, 16, 24]],
  ['dressing', 192, 124, [0, 0, 24, 44]],
  ['chaise', 34, 52, [3, 20, 14, 7]],
];

// Boîte de collision du perso : ses pieds seulement (10×5 px), en bas de son image 16×24
// Cadre d'une image du perso (toutes les tenues : planches 72×128 = 3 × 4 cases de 24×32)
export const CADRE = { largeur: 24, hauteur: 32 };
// Boîte de collision = les pieds, en bas au centre du cadre
export const PIEDS = { largeur: 10, hauteur: 5, dx: 7, dy: 27 };
// Zone où les pieds peuvent aller : le parquet (sous les 3 rangées de mur) [x, y, largeur, hauteur]
export const LIMITES = [8, 44, 208, 124];

// Profondeur d'un meuble = BAS de sa trace au sol (moins un demi-pixel) : le perso n'est dessiné
// devant que si ses pieds sont plus bas que tout le meuble. Avant le 7 déc c'était le HAUT de la
// trace : à côté d'un meuble haut (dressing, étagère, télé) ou juste derrière un meuble bas
// (Dragon Ball / Hollow Knight), il passait devant et semblait monter dessus.
export const profondeurMeuble = (y, pieds) => y + pieds[1] + pieds[3] - 0.5;

// Objets avec lesquels on peut interagir.
// zone = où doivent se trouver les PIEDS du perso [x, y, largeur, hauteur]
// regard = direction dans laquelle il doit regarder
// texte = ce que dit l'indice (une fonction s'il change, ex. allumer / éteindre la télé)
// Les objets « bulle » affichent leur texte de content/objets.json (même clé que nom).
export const INTERACTIONS = [
  { nom: 'pc', zone: [14, 70, 64, 18], regard: 'haut', texte: 'Utiliser le PC' },
  // Le lit (collision x 22→68, y 114→168) : par sa droite, ou par le haut
  { nom: 'lit', zone: [68, 118, 12, 48], regard: 'gauche', texte: 'Se reposer' },
  { nom: 'lit', zone: [22, 100, 46, 14], regard: 'bas', texte: 'Se reposer' },
  // La télé : devant la commode (collision x 100→164, y 48→70), en regardant vers le haut
  { nom: 'tele', zone: [100, 71, 64, 10], regard: 'haut', texte: (s) => (s.tele.allumee ? 'Éteindre la télé' : 'Allumer la télé') },
  // Le dressing (collision x 192→216, y 124→168) : par sa gauche
  { nom: 'dressing', zone: [178, 126, 10, 42], regard: 'droite', texte: 'Ouvrir le dressing' },
  // Objets décoratifs : une bulle de description
  { nom: 'dragon_ball', bulle: true, zone: [146, 138, 17, 16], regard: 'bas', texte: 'Regarder la Dragon Ball' },
  { nom: 'hollow_knight', bulle: true, zone: [163, 138, 17, 16], regard: 'bas', texte: 'Regarder la figurine' },
  { nom: 'drapeau', bulle: true, zone: [169, 49, 14, 14], regard: 'haut', texte: 'Regarder le drapeau' },
  { nom: 'porte', bulle: true, zone: [184, 49, 28, 9], regard: 'haut', texte: 'Écouter à la porte' },
  { nom: 'etagere', bulle: true, zone: [186, 60, 10, 40], regard: 'droite', texte: 'Regarder l\'étagère' },
  { nom: 'chaussures', bulle: true, zone: [186, 101, 10, 23], regard: 'droite', texte: 'Regarder les baskets' },
  { nom: 'chevet', bulle: true, zone: [68, 140, 18, 15], regard: 'bas', texte: 'Regarder la table de chevet' },
  { nom: 'chevet', bulle: true, zone: [88, 154, 8, 14], regard: 'gauche', texte: 'Regarder la table de chevet' },
  { nom: 'tour', bulle: true, zone: [80, 67, 18, 10], regard: 'haut', texte: 'Regarder la tour du PC' },
  { nom: 'lucarne', bulle: true, zone: [13, 75, 8, 24], regard: 'gauche', texte: 'Regarder par la lucarne' },
];
// Écran de la télé dans l'image de la chambre (dessinée et ambiances) : intérieur du cadre noir
export const ECRAN_TELE = { x: 106, y: 20, l: 52, h: 24 };


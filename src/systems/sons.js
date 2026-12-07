// Sons du jeu (chambre Phaser + OS HTML) : un seul module pour tout le site.
// Les fichiers .wav sont générés par docs/design/outils/gen-sons.py.
// Coupé par défaut (ne pas surprendre un recruteur au bureau) ; le choix est retenu.

// Pas de bruit de pas : testé le 6 déc, trop répétitif à l'écoute
const SONS = ['dialogue', 'pc-allumage', 'fenetre-ouvrir', 'fenetre-fermer', 'notification'];
const VOLUME = 0.35; // volume général du site (0 = muet, 1 = volume des fichiers) : régler ici
// Musique de fond de la chambre (en boucle) : fichier fourni par quentin dans public/assets/audio/.
// Absent = pas de musique, sans erreur. Coupée dans l'OS, et avec le reste du son.
const MUSIQUE = 'assets/audio/musique-chambre.mp3';
// Par rapport au volume général. 0.5 → 0.35 le 7 déc (-30 %) : plus douce en fond.
// Le bouton haut-parleur (et la touche M) coupe/rallume toujours tout : la musique suit.
const VOLUME_MUSIQUE = 0.35;
const CLE = 'portfolio-son'; // clé dans localStorage : 'oui' si le visiteur a activé le son

// Web Audio plutôt que <audio> : pas de délai, et le même son peut se superposer (bips rapides)
let contexte = null;
let volume = null; // nœud de volume : tous les sons passent par lui
const tampons = {}; // nom → son décodé, prêt à jouer
let actif = localStorage.getItem(CLE) === 'oui';
let musiqueTampon = null; // musique décodée
let musiqueGain = null;   // son volume à elle (pour les fondus)
let musiqueSource = null; // la boucle en cours
let enChambre = true;     // false quand l'OS est ouvert
let teleAllumee = false;  // true pendant que la télé de la chambre joue (la musique s'efface)
const abonnes = new Set(); // fonctions prévenues quand on coupe / rallume le son (la télé)

// Le navigateur interdit le son avant un clic ou une touche : on crée le contexte à ce moment-là
function preparer() {
  if (contexte) return contexte.resume().then(majMusique);
  contexte = new AudioContext();
  volume = contexte.createGain();
  volume.gain.value = VOLUME;
  volume.connect(contexte.destination);
  for (const nom of SONS) {
    fetch(`assets/audio/${nom}.wav`) // chemin relatif, comme les images (base './' de Vite)
      .then((r) => r.arrayBuffer())
      .then((donnees) => contexte.decodeAudioData(donnees))
      .then((tampon) => { tampons[nom] = tampon; })
      .catch(() => {}); // un son manquant ne doit jamais casser le jeu
  }
  musiqueGain = contexte.createGain();
  musiqueGain.gain.value = 0; // démarre muette, puis fondu
  musiqueGain.connect(volume);
  fetch(MUSIQUE)
    .then((r) => r.arrayBuffer())
    .then((donnees) => contexte.decodeAudioData(donnees))
    .then((tampon) => { musiqueTampon = tampon; majMusique(); })
    .catch(() => {});
}

// Lance la boucle si besoin, puis fondu (0,8 s) vers le bon volume : audible seulement
// si le son est activé ET qu'on est dans la chambre
function majMusique() {
  if (!contexte || !musiqueTampon) return;
  const audible = actif && enChambre && !teleAllumee;
  if (audible && !musiqueSource) {
    musiqueSource = contexte.createBufferSource();
    musiqueSource.buffer = musiqueTampon;
    musiqueSource.loop = true;
    musiqueSource.connect(musiqueGain);
    musiqueSource.start();
  }
  const t = contexte.currentTime;
  musiqueGain.gain.cancelScheduledValues(t);
  musiqueGain.gain.setValueAtTime(musiqueGain.gain.value, t);
  musiqueGain.gain.linearRampToValueAtTime(audible ? VOLUME_MUSIQUE : 0, t + 0.8);
}

// Appelé par l'OS : false à l'allumage du PC, true quand on revient dans la chambre
export function musiqueChambre(oui) {
  enChambre = oui;
  majMusique();
}
// Appelé par la télé : true = elle joue (la musique s'efface), false = éteinte (la musique revient)
export function musiqueTele(allumee) {
  teleAllumee = allumee;
  majMusique();
}

// Être prévenu quand le visiteur coupe ou rallume le son (bouton haut-parleur, touche M).
// Renvoie une fonction pour se désabonner.
export function surChangementSon(fn) {
  abonnes.add(fn);
  return () => abonnes.delete(fn);
}

// Si le son était déjà activé à la visite précédente : on prépare au premier geste.
// capture: true = on passe AVANT les autres (le calque d'accueil bloque les touches derrière lui)
function auPremierGeste() {
  if (!actif) return;
  preparer();
  if (contexte.state === 'running') {
    window.removeEventListener('pointerdown', auPremierGeste, true);
    window.removeEventListener('keydown', auPremierGeste, true);
  }
}
window.addEventListener('pointerdown', auPremierGeste, true);
window.addEventListener('keydown', auPremierGeste, true);

// Joue un son par son nom (ex. jouer('notification')). Ne fait rien si le son est coupé.
export function jouer(nom) {
  if (!actif || !contexte || !tampons[nom]) return;
  const source = contexte.createBufferSource();
  source.buffer = tampons[nom];
  source.connect(volume);
  source.start();
}

// Pour le bouton haut-parleur (étape 3) : bascule et retient le choix
export function basculerSon() {
  actif = !actif;
  localStorage.setItem(CLE, actif ? 'oui' : 'non');
  if (actif) preparer(); // appelé depuis un clic : le navigateur autorise le son
  majMusique(); // coupe (ou relance) la musique avec le reste
  abonnes.forEach((fn) => fn(actif));
  return actif;
}

export const sonActif = () => actif;
// Volume de référence du site (pour les médias hors Web Audio, comme la vidéo de la télé)
export const VOLUME_SITE = VOLUME;

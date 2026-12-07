// L'OS du PC : un calque HTML plein page, encadré comme un écran.
// Bureau (icônes) + fenêtres + barre des tâches.
import './os.css';
import './saisons.css'; // petites décos selon la saison (#os[data-theme=…])
import { initFenetres, ouvrirFenetre, fermerToutes, reduireToutes, fermerDevant, styleIcone } from './fenetres.js';
import { creerMessagerie } from './messagerie.js';
import { creerProjets, montrerProjet } from './projets.js';
import { creerCompetences } from './competences.js';
import { creerContact } from './contact.js';
import { creerMoi } from './moi.js';
import { jouer, musiqueChambre } from '../systems/sons.js';
import { ambiance } from '../systems/ambiance.js';

const calque = document.getElementById('ui');
let ecran = null;      // l'élément #os, créé une seule fois
let quandFerme = null; // fonction appelée à la fermeture (le perso se relève)
let horloge = null;    // minuteur de l'heure
let endormis = [];     // éléments rendus « inert » pendant que l'OS est ouvert

// OS = fenêtre modale : tout ce qui est derrière (le jeu, le dialogue, les indices…) devient inert.
// inert = ni clic, ni Tab, ni lecteur d'écran. Seuls l'OS et le bouton son restent utilisables.
function endormirDerriere() {
  const derriere = [document.getElementById('jeu'), ...calque.children]
    .filter((el) => el !== ecran && !el.classList.contains('bouton-son') && !el.inert);
  derriere.forEach((el) => { el.inert = true; });
  endormis = derriere; // on ne réveillera que ceux qu'on a endormis nous-mêmes
}

function reveillerDerriere() {
  endormis.forEach((el) => { el.inert = false; });
  endormis = [];
}

// Les icônes du bureau, dans l'ordre d'affichage (2 colonnes)
const ICONES_BUREAU = [
  { id: 'messagerie', titre: 'Messagerie' },
  { id: 'projets', titre: 'Projets' },
  { id: 'moi', titre: 'Moi' },
  { id: 'cv', titre: 'CV.pdf' },
  { id: 'competences', titre: 'Compé&shy;tences' }, // &shy; = coupure possible
  { id: 'contact', titre: 'Contact' },
];

// Ce que chaque icône ouvre. Taille des fenêtres en pixels « jeu » (× --px à l'écran).
const APPLIS = {
  messagerie: { titre: 'Messagerie', largeur: 252, hauteur: 164, contenu: creerMessagerie },
  projets: { titre: 'Projets', largeur: 252, hauteur: 168, contenu: creerProjets },
  // Moi : assez grande pour tout voir sans défiler (perso qui tourne compris) dès 1366×768.
  // Fenêtre du navigateur plus petite : max-height + défilement (os.css, .fenetre-corps).
  moi: { titre: 'Moi', largeur: 430, hauteur: 198, contenu: creerMoi },
  competences: { titre: 'Compétences', largeur: 260, hauteur: 176, contenu: creerCompetences },
  contact: { titre: 'Contact', largeur: 200, hauteur: 150, contenu: creerContact },
};

// silencieux : pas de son d'ouverture (ex. la messagerie à l'allumage, qui a déjà son son)
export function ouvrirAppli(id, silencieux = false) {
  if (id === 'cv') {
    // Le PDF s'ouvre dans un nouvel onglet (BASE_URL = './' en ligne, voir vite.config.js)
    window.open(import.meta.env.BASE_URL + 'cv/CV-Quentin-Bulot.pdf', '_blank', 'noopener');
    return;
  }
  const a = APPLIS[id];
  // contenu passé comme fonction : créé seulement si la fenêtre n'est pas déjà ouverte
  // (sinon chaque clic relançait la messagerie et ses carillons)
  ouvrirFenetre(id, { ...a, icone: id, contenu: a.contenu, silencieux });
}

function creerEcran() {
  ecran = document.createElement('section');
  ecran.id = 'os';
  ecran.hidden = true;
  ecran.setAttribute('aria-label', 'Le PC de Quentin');
  ecran.innerHTML = `
    <div class="os-cadre">
      <div class="os-ecran">
        <ul class="bureau" aria-label="Bureau">
          ${ICONES_BUREAU.map((i) => `
            <li><button type="button" class="icone-bureau" data-ouvre="${i.id}">
              <i class="icone-16" style="${styleIcone(i.id)}"></i><span>${i.titre}</span>${i.id === 'cv' ? '<span class="lu"> (nouvel onglet)</span>' : ''}
            </button></li>`).join('')}
        </ul>
        <nav class="os-barre" aria-label="Barre des tâches">
          <button type="button" class="bouton-pixel" data-action="bureau" title="Afficher le bureau">QB</button>
          <div class="os-onglets"></div>
          <time class="os-heure"></time>
          <button type="button" class="bouton-pixel rouge os-fermer">Éteindre</button>
        </nav>
      </div>
      <div class="os-led"></div>
    </div>`;

  initFenetres(ecran.querySelector('.os-ecran'), ecran.querySelector('.os-onglets'));

  // Un seul écouteur pour tous les boutons qui ouvrent une appli (icônes, « Contact » de la messagerie…)
  ecran.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ouvre]');
    if (b) ouvrirAppli(b.dataset.ouvre);
    const p = e.target.closest('[data-projet]'); // une preuve dans Compétences → fiche du projet
    if (p) { ouvrirAppli('projets'); montrerProjet(p.dataset.projet); }
  });
  ecran.querySelector('[data-action="bureau"]').addEventListener('click', reduireToutes);
  ecran.querySelector('.os-fermer').addEventListener('click', fermerOS);
  calque.appendChild(ecran);

  // Même saison et même heure que la chambre : le CSS s'appuie sur ces attributs
  // (data-theme="noel" → décos de saison.css ; data-phase pour de futures ambiances d'OS)
  marquerAmbiance(ambiance.etat());
  ambiance.surChangement(marquerAmbiance);
}

function marquerAmbiance(etat) {
  ecran.dataset.theme = etat.theme;
  ecran.dataset.phase = etat.phase;
}

// L'heure en chiffres pixel 5×7 dessinés (pas une police) : nets à tout zoom, tous de la même
// largeur (rien ne bouge quand les minutes défilent), zéro barré, 1 et 7 bien distincts.
// 1 = pixel allumé. Le texte réel reste lu par les lecteurs d'écran (aria-label).
const CHIFFRES = {
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
  3: ['11111', '00010', '00100', '00010', '00001', '10001', '01110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
  ':': ['0', '0', '1', '0', '1', '0', '0'],
};
function chiffrePixel(c) {
  const lignes = CHIFFRES[c];
  if (!lignes) return '';
  let d = '';
  lignes.forEach((ligne, y) => [...ligne].forEach((bit, x) => { if (bit === '1') d += `M${x} ${y}h1v1h-1z`; }));
  const l = lignes[0].length;
  return `<svg class="${c === ':' ? 'deux-points' : 'chiffre'}" viewBox="0 0 ${l} 7" shape-rendering="crispEdges" aria-hidden="true"><path d="${d}"/></svg>`;
}

function majHeure() {
  const t = ecran.querySelector('.os-heure');
  const d = new Date();
  const texte = d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  if (t.getAttribute('aria-label') !== texte) t.innerHTML = [...texte].map(chiffrePixel).join('');
  t.setAttribute('aria-label', texte);
  t.dateTime = d.toISOString();
}

// Échap ferme d'abord la fenêtre de devant ; plus de fenêtre → on éteint le PC
function surTouche(e) {
  if (e.key === 'Escape' && !fermerDevant()) fermerOS();
}

export function ouvrirOS(fermeture) {
  if (!ecran) creerEcran();
  quandFerme = fermeture;
  ecran.hidden = false;
  endormirDerriere();
  majHeure();
  horloge = setInterval(majHeure, 10000);
  marquerAmbiance(ambiance.verifier()); // la saison a pu changer depuis (minuit le 30 novembre…)
  // requestAnimationFrame : laisse le navigateur afficher l'état de départ,
  // puis ajoute .ouvert pour que la transition CSS se joue
  requestAnimationFrame(() => ecran.classList.add('ouvert'));
  jouer('pc-allumage');
  musiqueChambre(false); // fondu : la musique de la chambre s'efface dans l'OS
  ecran.querySelector('.icone-bureau').focus(); // à la fermeture de la messagerie, on revient ici
  ouvrirAppli('messagerie', true); // le message d'accueil m'attend (et prend le focus)
  document.addEventListener('keydown', surTouche);
}

export function fermerOS() {
  if (!ecran || ecran.hidden) return;
  document.removeEventListener('keydown', surTouche);
  clearInterval(horloge);
  ecran.classList.remove('ouvert');
  // On attend la fin du fondu avant de cacher et de rendre la main au jeu
  setTimeout(() => {
    ecran.hidden = true;
    reveillerDerriere();
    fermerToutes(); // au prochain allumage, on repart d'un bureau propre
    musiqueChambre(true); // retour dans la chambre : la musique revient
    if (quandFerme) quandFerme();
  }, 300);
}

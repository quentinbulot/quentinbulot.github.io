// Boîte de dialogue en bas de l'écran, avec mon portrait à gauche.
// Le texte s'écrit lettre par lettre ; E / Espace / Entrée = tout afficher, puis ligne suivante.
// Au doigt (ou à la souris) : toucher le jeu ou le bouton A de la manette fait pareil.
import { jouer } from '../systems/sons.js';

const calque = document.getElementById('ui');
const VITESSE = 30; // ms par lettre
const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let boite, texteVu, texteLu; // éléments HTML, créés une fois
let lignes = [], i = 0, lettre = 0, minuteur = null, quandFini = null, sceneCourante = null;
function creer() {
  boite = document.createElement('div');
  boite.className = 'dialogue';
  boite.hidden = true;
  boite.innerHTML = `
    <div class="dialogue-portrait" aria-hidden="true"></div>
    <p class="dialogue-texte" aria-hidden="true"></p>
    <p class="lu" aria-live="polite"></p>
    <span class="dialogue-suite" aria-hidden="true"></span>`;
  texteVu = boite.querySelector('.dialogue-texte');
  texteLu = boite.querySelector('.lu');
  boite.addEventListener('click', avancer);
  calque.appendChild(boite);
}

// Cale la boîte sur le bas du canvas (au zoom courant)
function placer() {
  const r = sceneCourante.game.canvas.getBoundingClientRect();
  const z = r.width / sceneCourante.scale.width;
  calque.style.setProperty('--z', z);
  boite.style.left = r.left + 'px';
  boite.style.top = r.top + 'px';
  boite.style.width = r.width + 'px';
  boite.style.height = r.height + 'px';
}

function ecrire() {
  clearInterval(minuteur);
  const texte = lignes[i];
  texteLu.textContent = texte; // le lecteur d'écran lit la phrase entière d'un coup
  boite.classList.remove('fini');
  lettre = SANS_ANIM ? texte.length : 0;
  texteVu.textContent = texte.slice(0, lettre);
  minuteur = setInterval(() => {
    lettre++;
    texteVu.textContent = texte.slice(0, lettre);
    if (lettre % 3 === 1) jouer('dialogue'); // un bip toutes les 3 lettres (sinon ça mitraille)
    if (lettre >= texte.length) terminerLigne();
  }, VITESSE);
  if (SANS_ANIM) terminerLigne();
}

function terminerLigne() {
  clearInterval(minuteur);
  lettre = lignes[i].length;
  texteVu.textContent = lignes[i];
  boite.classList.add('fini'); // affiche la petite flèche « suite »
}

function surTouche(e) {
  if (!['e', 'E', ' ', 'Enter'].includes(e.key) || e.repeat) return;
  e.preventDefault();
  avancer();
}

function avancer() {
  if (lettre < lignes[i].length) return terminerLigne(); // 1er appui : tout afficher
  i++;
  if (i < lignes.length) return ecrire();               // ligne suivante
  fermer();
}

function fermer() {
  document.removeEventListener('keydown', surTouche);
  document.removeEventListener('bouton-a', avancer);
  window.removeEventListener('resize', placer);
  boite.hidden = true;
  if (quandFini) quandFini();
}

// dire(scene, ['phrase 1', 'phrase 2'], () => { ...après le dialogue... })
// options.portrait = false : bulle de description façon Pokémon (objets de la chambre), sans mon portrait
export function dire(scene, texte, fin, options = {}) {
  if (!boite) creer();
  boite.classList.toggle('sans-portrait', options.portrait === false);
  sceneCourante = scene;
  lignes = texte;
  i = 0;
  quandFini = fin;
  placer();
  boite.hidden = false;
  ecrire();
  document.addEventListener('keydown', surTouche);
  document.addEventListener('bouton-a', avancer);
  window.addEventListener('resize', placer);
}

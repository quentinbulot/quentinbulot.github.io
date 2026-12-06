// Manette tactile façon console portable : croix à gauche, bouton A à droite.
// Visible seulement sur un écran tactile. Au clavier, rien ne change.
// Images : public/assets/ui/croix.png et bouton-a.png (docs/design/outils/gen-manette.py)
//
// Portrait : le jeu en haut, la manette sur un panneau en dessous (comme une 3DS).
// Paysage : le jeu au centre, la croix à gauche, A à droite.

const calque = document.getElementById('ui');
const IMAGES = ['neutre', 'haut', 'bas', 'gauche', 'droite']; // ordre dans croix.png
const MORT = 0.25; // zone morte au centre de la croix (en part du rayon)

// Ce que lit la chambre à chaque image : direction de la croix (-1, 0 ou 1)
export const croix = { vx: 0, vy: 0 };

// Téléphone ou tablette ? Pointeur principal = doigt (« coarse ») ET pas de survol possible.
// Un PC (souris, pavé tactile), même avec un écran tactile, a « hover » : pas de manette.
const tactile = window.matchMedia('(hover: none) and (pointer: coarse)').matches;
export const estTactile = () => tactile;

// Portrait tactile = la disposition 3DS (main.js en a besoin pour le zoom du jeu)
export function modePortrait() {
  return tactile && window.innerHeight > window.innerWidth;
}

let el = null;

export function creerManette(jeu) {
  el = document.createElement('div');
  el.className = 'manette';
  el.hidden = !tactile;
  el.setAttribute('aria-hidden', 'true'); // doublon du clavier : inutile au lecteur d'écran
  el.innerHTML = `
    <div class="manette-croix"></div>
    <button type="button" class="manette-a" tabindex="-1"></button>`;
  calque.appendChild(el);

  brancherCroix(el.querySelector('.manette-croix'));

  // Bouton A = E / Espace : on prévient qui écoute (chambre, dialogue, accueil)
  const a = el.querySelector('.manette-a');
  a.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // pas de focus, pas de double clic qui zoome
    a.classList.add('appui');
    document.dispatchEvent(new CustomEvent('bouton-a'));
  });
  const relacher = () => a.classList.remove('appui');
  a.addEventListener('pointerup', relacher);
  a.addEventListener('pointercancel', relacher);

  window.addEventListener('resize', () => requestAnimationFrame(() => placer(jeu)));
  placer(jeu);
}

// La croix : on regarde où est le doigt par rapport au centre.
// Diagonales permises, comme au clavier (Z + D…).
function brancherCroix(zone) {
  let doigt = null; // un seul doigt suivi à la fois

  function lire(e) {
    const r = zone.getBoundingClientRect();
    const dx = (e.clientX - r.left - r.width / 2) / (r.width / 2);  // -1 … 1
    const dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
    // Une direction compte si elle dépasse la zone morte ET au moins la moitié de l'autre
    croix.vx = Math.abs(dx) > MORT && Math.abs(dx) > Math.abs(dy) / 2 ? Math.sign(dx) : 0;
    croix.vy = Math.abs(dy) > MORT && Math.abs(dy) > Math.abs(dx) / 2 ? Math.sign(dy) : 0;
    montrer();
  }
  function lacher(e) {
    if (e.pointerId !== doigt) return;
    doigt = null;
    croix.vx = croix.vy = 0;
    montrer();
  }
  // Image affichée : la branche la plus enfoncée (gauche/droite l'emporte, comme le perso)
  function montrer() {
    const nom = croix.vx < 0 ? 'gauche' : croix.vx > 0 ? 'droite'
      : croix.vy < 0 ? 'haut' : croix.vy > 0 ? 'bas' : 'neutre';
    zone.style.backgroundPositionX = `${IMAGES.indexOf(nom) * 25}%`; // 5 images → 0, 25 … 100 %
  }

  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    doigt = e.pointerId;
    zone.setPointerCapture(doigt); // le doigt peut glisser hors de la croix sans la lâcher
    lire(e);
  });
  zone.addEventListener('pointermove', (e) => { if (e.pointerId === doigt) lire(e); });
  zone.addEventListener('pointerup', lacher);
  zone.addEventListener('pointercancel', lacher);
}

// Taille d'un pixel de manette (--m) et position du panneau
function placer(jeu) {
  if (!tactile) return;
  const r = jeu.canvas.getBoundingClientRect();
  if (modePortrait()) {
    el.classList.add('portrait');
    el.style.top = r.bottom + 'px'; // le panneau commence sous l'écran du jeu
    el.style.setProperty('--m', Math.max(2, Math.floor(window.innerWidth / 90)) + 'px');
  } else {
    el.classList.remove('portrait');
    el.style.top = '';
    // Les boutons tiennent dans la marge à côté du jeu
    const marge = r.left;
    el.style.setProperty('--m', Math.min(4, Math.max(2, Math.floor(marge / 38))) + 'px');
  }
}

// Petits textes HTML posés PAR-DESSUS le canvas du jeu.
// Pourquoi du HTML ? Le jeu ne fait que 224×176 px : du texte dessiné dedans serait
// minuscule. En HTML il reste net à tout zoom et les lecteurs d'écran peuvent le lire.

const calque = document.getElementById('ui'); // la div de index.html

// Convertit une position du jeu (en pixels « jeu ») en position dans la page.
// z = combien de pixels écran fait 1 pixel du jeu (le zoom entier de main.js)
function versPage(scene, x, y) {
  const r = scene.game.canvas.getBoundingClientRect();
  const z = r.width / scene.scale.width;
  return { x: r.left + x * z, y: r.top + y * z, z };
}

// Taille de police proportionnelle au zoom (5 px « jeu » de haut)
function taillePolice(z) {
  return Math.round(5 * z) + 'px';
}

// Largeur (px jeu) de chaque touche dessinée par docs/design/outils/gen-ui-touches.py
const TOUCHES = {
  E: ['E', 11], A: ['Bouton A', 11], espace: ['Espace', 29], Z: ['Z', 11], Q: ['Q', 11], S: ['S', 11], D: ['D', 11],
  haut: ['Flèche haut', 11], bas: ['Flèche bas', 11], gauche: ['Flèche gauche', 11], droite: ['Flèche droite', 11],
};

// HTML d'une touche pixel art. L'image contient 2 états côte à côte (relevée | enfoncée) ;
// le CSS n'en montre qu'un à la fois. aria-label = ce que lit un lecteur d'écran.
export function touche(nom) {
  const [texte, largeur] = TOUCHES[nom];
  return `<span class="touche" role="img" aria-label="${texte}" ` +
    `style="--w:${largeur}; background-image:url(assets/ui/touche-${nom}.png)"></span>`;
}

// Crée un élément d'indice (caché au départ) et le range dans le calque
export function creerIndice(classe) {
  const el = document.createElement('div');
  el.className = 'indice ' + classe;
  el.hidden = true;
  calque.appendChild(el);
  return el;
}

// Affiche l'indice centré au-dessus du point (x, y) du jeu
// texteLu = phrase lue par les lecteurs d'écran (l'indice ne montre que des touches)
export function afficherIndice(el, scene, html, x, y, texteLu) {
  if (texteLu) html += `<span class="lu">${texteLu}</span>`; // invisible, mais lu
  const p = versPage(scene, x, y);
  if (el.innerHTML !== html) el.innerHTML = html; // évite de réécrire 60 fois/s
  el.style.left = p.x + 'px';
  el.style.top = p.y + 'px';
  el.style.fontSize = taillePolice(p.z);
  calque.style.setProperty('--z', p.z); // le CSS dessine cadres et touches à ce zoom
  el.hidden = false;
}

export function cacherIndice(el) {
  el.hidden = true;
}

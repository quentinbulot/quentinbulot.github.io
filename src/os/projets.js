// Fenêtre Projets : un dossier avec une vignette par projet, puis la fiche du projet.
// Les projets sont lus dans content/projets/*.json : ajouter un projet = ajouter un fichier.

// Projets lus d'abord dans content/ (affichage immédiat), puis remplacés par ceux de l'API
// si elle répond (voir plus bas). Si elle dort, le visiteur garde content/ sans rien remarquer.
import { API, attendreApi } from '../systems/api.js';
import { ouvrirFenetre } from './fenetres.js';

// import.meta.glob (Vite) : importe tous les JSON du dossier au moment du build
const fichiers = import.meta.glob('../../content/projets/*.json', { eager: true, import: 'default' });
export const PROJETS = Object.values(fichiers).sort((a, b) => a.ordre - b.ordre);

const BASE = import.meta.env.BASE_URL; // './' en ligne (vite.config.js)

// Échappe le texte (JSON ou API) avant de le mettre dans du HTML. « ' » aussi : il ferme url('…') dans style
const sur = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// Lien externe (http(s)://…) → tel quel ; sinon chemin interne préfixé par BASE
// (un « javascript:… » devient « ./javascript:… » : un simple chemin, inoffensif)
const adresse = (url) => (/^https?:\/\//.test(url) ? url : BASE + url);
// Adresse prête à aller dans href="…" / src="…" / url('…') : vérifiée PUIS échappée
const lien = (url) => sur(adresse(url));

let racineOuverte = null; // la fenêtre Projets affichée (pour montrerProjet)

// Dès que le ping dit « réveillée », on demande la liste à l'API
attendreApi().then(async (reveillee) => {
  if (!reveillee) return; // l'API dort : on garde content/
  try {
    const reponse = await fetch(`${API}/api/projets`, { signal: AbortSignal.timeout(10_000) });
    const liste = await reponse.json();
    if (!reponse.ok || !Array.isArray(liste) || !liste.length) return;
    // On remplit le MÊME tableau (splice) : competences.js, qui l'importe, voit aussi la mise à jour
    PROJETS.splice(0, PROJETS.length, ...liste);
    // Si la grille est affichée en ce moment, on la redessine (pas si une fiche est ouverte)
    if (racineOuverte?.isConnected && racineOuverte.querySelector('.grille-projets')) afficherListe(racineOuverte);
  } catch {
    // réponse trop lente ou illisible : on garde content/
  }
});

export function creerProjets() {
  const racine = document.createElement('div');
  racineOuverte = racine;
  racine.className = 'projets';
  afficherListe(racine);
  return racine;
}

// Vue 1 : la grille de vignettes
function afficherListe(racine) {
  racine.innerHTML = `
    <p class="chemin">C:\\Quentin\\Projets <span>${PROJETS.length} éléments</span></p>
    <ul class="grille-projets">
      ${PROJETS.map((p) => `
        <li><button type="button" class="carte-projet" data-id="${sur(p.id)}">
          <!-- 2 couches : la vignette pixel (si elle existe) par-dessus la capture recadrée.
               Un projet ajouté depuis l'admin n'a pas de vignette pixel : on voit sa capture. -->
          <span class="vignette" style="background-image:url('${BASE}assets/projets/vignettes/${encodeURIComponent(p.id)}.png'), url('${p.visuel ? lien(p.visuel) : ''}')"></span>
          <span class="carte-titre">${sur(p.titre)}</span>
        </button></li>`).join('')}
    </ul>`;
  racine.querySelectorAll('.carte-projet').forEach((b) =>
    b.addEventListener('click', () => afficherFiche(racine, PROJETS.find((p) => p.id === b.dataset.id))));
  racine.scrollTop = 0;
}

// Vue 2 : la fiche d'un projet
function afficherFiche(racine, p) {
  const liens = (p.liens || []).filter((l) => l.url); // un lien sans adresse n'est pas affiché
  const capture = p.visuel; // peut manquer pour un projet ajouté sans image
  racine.innerHTML = `
    <p class="chemin"><button type="button" class="bouton-pixel retour">&lt; Projets</button> ${sur(p.titre)}</p>
    <article class="fiche">
      ${capture ? `<button type="button" class="capture" title="Agrandir">
        <img src="${lien(capture)}" alt="Capture du projet ${sur(p.titre)}"><span class="lu"> (agrandir dans une fenêtre Photo)</span>
      </button>` : '<span></span>'}
      <div class="fiche-texte">
        <h3>${sur(p.titre)}</h3>
        <p class="accroche">${sur(p.accroche)}</p>
        <h4>Ce que j'ai fait</h4>
        <ul class="realisations">${p.realisations.map((r) => `<li>${sur(r)}</li>`).join('')}</ul>
        <ul class="etiquettes">
          ${p.langages.map((t) => `<li class="langage">${sur(t)}</li>`).join('')}
          ${p.outils.map((t) => `<li>${sur(t)}</li>`).join('')}
        </ul>
        ${liens.length ? `<p class="liens">${liens.map((l) => `
          <a class="bouton-pixel jaune" href="${lien(l.url)}" target="_blank" rel="noopener">${sur(l.label)}<span class="lu"> (nouvel onglet)</span></a>
          ${l.info ? `<small>${sur(l.info)}</small>` : ''}`).join('')}</p>` : ''}
      </div>
    </article>`;
  racine.querySelector('.retour').addEventListener('click', () => afficherListe(racine));
  racine.querySelector('.capture')?.addEventListener('click', () => ouvrirPhoto(p));
  racine.querySelector('.retour').focus();
  racine.scrollTop = 0;
}

// ---------- Fenêtre « Photo » : la capture d'un projet, en grand, DANS l'OS ----------
// Même gestionnaire que les autres fenêtres (déplacer, mettre devant, réduire, fermer).
// Une seule image par projet : pas de carrousel. L'image est centrée, jamais déformée (contain).
const PHOTO_MAX = { largeur: 320, hauteur: 200 }; // en pixels d'OS (× --px), barre de titre comprise
const TITRE_PHOTO = 13 + 2; // hauteur de la barre de titre + bordures (os.css)

function ouvrirPhoto(p) {
  const url = adresse(p.visuel);
  const ouvrir = (largeurImage, hauteurImage) => {
    // Taille de la fenêtre au format de l'image (si on la connaît), dans la limite PHOTO_MAX
    let l = PHOTO_MAX.largeur;
    let h = PHOTO_MAX.hauteur;
    if (largeurImage && hauteurImage) {
      const echelle = Math.min(PHOTO_MAX.largeur / largeurImage, (PHOTO_MAX.hauteur - TITRE_PHOTO) / hauteurImage);
      l = Math.max(120, Math.round(largeurImage * echelle));
      h = Math.max(80, Math.round(hauteurImage * echelle) + TITRE_PHOTO);
    }
    ouvrirFenetre('photo-' + p.id, {
      titre: `Photo — ${sur(p.titre)}`,
      icone: 'projets',
      largeur: l,
      hauteur: h,
      contenu: () => {
        const cadre = document.createElement('figure');
        cadre.className = 'photo';
        const img = document.createElement('img');
        img.src = url; // propriété DOM : pas d'HTML à échapper
        img.alt = `Capture du projet ${p.titre}`;
        cadre.appendChild(img);
        return cadre;
      },
    });
  };
  // On lit la taille de l'image d'abord (elle est déjà en cache : on vient de l'afficher dans la fiche)
  const essai = new Image();
  essai.onload = () => ouvrir(essai.naturalWidth, essai.naturalHeight);
  essai.onerror = () => ouvrir();
  essai.src = url;
}

// Ouvre directement la fiche d'un projet (appelé depuis Compétences)
export function montrerProjet(id) {
  const p = PROJETS.find((x) => x.id === id);
  if (racineOuverte && p) afficherFiche(racineOuverte, p);
}

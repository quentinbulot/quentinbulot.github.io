// Fenêtre Moi : ma « fiche de personnage » façon RPG.
// Le visiteur vient de me jouer dans la chambre : ici il découvre le perso.
// Données : content/moi.json (texte, formation, expériences, CV) + content/contact.json (LinkedIn).
import moi from '../../content/moi.json';
import contact from '../../content/contact.json';
import { styleIcone } from './fenetres.js';

const BASE = import.meta.env.BASE_URL;
const sur = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function creerMoi() {
  const racine = document.createElement('div');
  racine.className = 'moi';

  // Parcours (formation) puis expériences ; la 1re formation est « en cours »
  const principales = moi.formation.map((f, i) => `
    <li class="${i === 0 ? 'en-cours' : 'finie'}">
      <b>${sur(f.intitule)}</b>
      <small>${sur(f.lieu)}${f.dates ? ' · ' + sur(f.dates) : ''}</small>
    </li>`).join('');
  const annexes = moi.experiences.map((e) => `
    <li class="finie">
      <b>${sur(e.poste)}</b>
      <small>${sur(e.entreprise)} · ${sur(e.lieu)} · ${sur(e.dates)}</small>
    </li>`).join('');

  racine.innerHTML = `
    <section class="perso-carte">
      <!-- Mon sprite qui tourne sur lui-même, comme un écran de sélection de personnage -->
      <div class="socle"><div class="perso-tourne" role="img" aria-label="Mon personnage en pixel art"></div></div>
      <h3>Quentin Bulot</h3>
      <p class="classe">Dev back-end · BUT MMI 2</p>
      <dl class="carac">
        <dt>Région</dt><dd>Normandie</dd>
        <dt>École</dt><dd>IUT Grand Ouest Normandie</dd>
        <dt>Objectif</dt><dd>École d'ingé IA / data</dd>
      </dl>
      <h4>Inventaire</h4>
      <ul class="inventaire">
        <li><a href="${BASE}${moi.cv_pdf}" target="_blank" rel="noopener" title="CV.pdf : ouvrir">
          <i class="icone-16" style="${styleIcone('cv')}"></i><span class="lu">CV en PDF (nouvel onglet)</span></a></li>
        <li><a href="${contact.linkedin}" target="_blank" rel="noopener" title="LinkedIn">
          <span class="objet-in" aria-hidden="true">in</span><span class="lu">Mon LinkedIn (nouvel onglet)</span></a></li>
        <!-- cases vides : du décor, cachées au lecteur d'écran -->
        <li aria-hidden="true"></li><li aria-hidden="true"></li><li aria-hidden="true"></li><li aria-hidden="true"></li>
      </ul>
    </section>
    <section class="journal">
      <div class="quete-actuelle">
        <span class="exclam" aria-hidden="true">!</span>
        <div><small>Je cherche</small><b>Un stage de dev à Caen, dès avril</b></div>
      </div>
      <p class="histoire">${sur(moi.texte)}</p>
      <!-- 2 colonnes côte à côte : toute la fiche tient sans défiler (1 colonne sur téléphone) -->
      <div class="moi-listes">
        <div><h4>Parcours</h4><ul class="quetes">${principales}</ul></div>
        <div><h4>Expériences</h4><ul class="quetes">${annexes}</ul></div>
      </div>
      <a class="bouton-pixel jaune telecharger" href="${BASE}${moi.cv_pdf}" download>Télécharger mon CV</a>
    </section>`;
  return racine;
}

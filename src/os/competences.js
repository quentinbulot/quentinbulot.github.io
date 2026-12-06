// Fenêtre Compétences : mes compétences par domaine, chacune reliée aux projets qui la prouvent.
// Un clic sur une vignette ouvre la fiche du projet dans la fenêtre Projets.
// Données : content/competences.json (groupes → elements + preuves = id de projets ou « experiences »)
import competences from '../../content/competences.json';
import { PROJETS } from './projets.js';

const BASE = import.meta.env.BASE_URL;
const sur = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// Une preuve = une mini-vignette cliquable (projet) ou un lien vers Moi (expériences)
function preuve(id) {
  if (id === 'experiences') {
    return `<button type="button" class="preuve" data-ouvre="moi">
      <span class="mini mini-moi"></span><span>Mes expériences</span></button>`;
  }
  const p = PROJETS.find((x) => x.id === id);
  if (!p) return '';
  return `<button type="button" class="preuve" data-projet="${p.id}">
    <span class="mini" style="background-image:url('${BASE}assets/projets/vignettes/${p.id}.png')"></span>
    <span>${sur(p.titre)}</span></button>`;
}

export function creerCompetences() {
  const racine = document.createElement('div');
  racine.className = 'competences';
  racine.innerHTML = competences.groupes.map((g, i) => `
    <section class="groupe${i === 0 ? ' specialite' : ''}">
      <h3>${sur(g.nom)}${i === 0 ? ' <small>ma spécialité</small>' : ''}</h3>
      <ul class="puces">${g.elements.map((e) => `<li>${sur(e)}</li>`).join('')}</ul>
      <p class="vu-dans">Vu dans :</p>
      <div class="preuves">${g.preuves.map(preuve).join('')}</div>
    </section>`).join('');
  return racine;
}

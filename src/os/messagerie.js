// Fenêtre Messagerie : mes messages d'accueil (content/accueil.json),
// qui arrivent un par un, avec « Quentin écrit… » entre deux.
import accueil from '../../content/accueil.json';
import { jouer } from '../systems/sons.js';

const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PAUSE = 900; // ms entre deux messages

// **gras** → <strong>, en échappant le reste (le texte vient d'un JSON, pas de HTML permis)
function enHTML(texte) {
  const sur = texte.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return sur.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

export function creerMessagerie() {
  const racine = document.createElement('div');
  racine.className = 'messagerie';
  racine.innerHTML = `
    <aside class="conv-liste">
      <div class="conv actif"><span class="avatar"></span><div>Quentin<small>${accueil.messages.length} messages</small></div></div>
    </aside>
    <div class="conv-fil">
      <ol class="fil" aria-live="polite"></ol>
      <div class="repondre">
        <span class="champ" aria-hidden="true">Écrire à Quentin…</span>
        <button type="button" class="bouton-pixel jaune" data-ouvre="contact">Contact</button>
      </div>
    </div>`;

  const fil = racine.querySelector('.fil');
  const ecrit = document.createElement('li');
  ecrit.className = 'ecrit';
  ecrit.textContent = 'Quentin écrit…';

  // Ajoute les messages un par un (tous d'un coup si l'animation est désactivée)
  accueil.messages.forEach((texte, i) => {
    const ajouter = () => {
      if (!racine.isConnected) return; // fenêtre fermée entre-temps : plus de message ni de son
      ecrit.remove();
      const li = document.createElement('li');
      li.className = 'msg';
      li.innerHTML = `<span class="avatar"></span><p class="bulle">${enHTML(texte)}</p>`;
      fil.appendChild(li);
      if (!SANS_ANIM) jouer('notification'); // un carillon par message qui arrive
      if (i < accueil.messages.length - 1) fil.appendChild(ecrit);
    };
    if (SANS_ANIM) ajouter();
    else setTimeout(ajouter, 300 + i * PAUSE);
  });

  return racine;
}

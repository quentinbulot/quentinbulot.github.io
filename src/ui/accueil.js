// Calque d'accueil, posé sur la chambre (pas d'écran titre séparé : decisions/003).
// 2 choix : visiter la chambre, ou accéder directement au PC et aux projets (le recruteur pressé).
// Pas de « version classique » à part : l'OS est en HTML, c'est lui qu'on rend accessible.
// Navigation comme un menu de jeu : ↑ ↓ (ou Z S) pour choisir, Entrée / Espace / E pour valider.

const calque = document.getElementById('ui');

export function montrerAccueil(scene, { commencer, ouvrirPC }) {
  const el = document.createElement('div');
  el.className = 'accueil';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-labelledby', 'accueil-titre');
  el.innerHTML = `
    <div class="accueil-boite">
      <h1 id="accueil-titre">Quentin Bulot</h1>
      <p class="accueil-sous">Étudiant en BUT MMI</p>
      <ul class="accueil-choix">
        <li><button type="button" data-choix="commencer">Commencer l'expérience
          <small>Suis l'histoire jusqu'à mes projets</small></button></li>
        <li><button type="button" data-choix="pc">Ouvrir le PC
          <small>Accéder directement à mes projets</small></button></li>
      </ul>
    </div>`;
  calque.appendChild(el);

  // Même calage que la boîte de dialogue : on se pose sur le canvas, au zoom courant
  const placer = () => {
    const r = scene.game.canvas.getBoundingClientRect();
    calque.style.setProperty('--z', r.width / scene.scale.width);
    Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  };
  placer();
  window.addEventListener('resize', placer);

  const choix = [...el.querySelectorAll('[data-choix]')];
  choix[0].focus(); // le curseur ▶ suit le focus (CSS :focus)

  // La souris déplace aussi le curseur, comme dans un menu de jeu
  choix.forEach((c) => c.addEventListener('mouseenter', () => c.focus()));

  function fermer(suite) {
    window.removeEventListener('resize', placer);
    document.removeEventListener('keydown', clavier, true);
    document.removeEventListener('bouton-a', boutonA);
    el.classList.add('ferme'); // fondu en paliers
    setTimeout(() => { el.remove(); suite(); }, 300);
  }

  function valider(c) {
    fermer(c.dataset.choix === 'pc' ? ouvrirPC : commencer);
  }

  el.addEventListener('click', (e) => {
    const c = e.target.closest('[data-choix]');
    if (c) valider(c);
  });

  // « true » = on écoute avant Phaser : le perso ne bouge pas pendant le menu
  function clavier(e) {
    const i = choix.indexOf(document.activeElement);
    const k = e.key.toLowerCase();
    if (['arrowdown', 's', 'arrowup', 'z'].includes(k)) {
      const pas = (k === 'arrowdown' || k === 's') ? 1 : -1;
      choix[(i + pas + choix.length) % choix.length].focus();
      e.preventDefault();
    } else if (['enter', ' ', 'e'].includes(k) && i >= 0) {
      valider(choix[i]);
      e.preventDefault();
    }
    e.stopPropagation();
  }
  document.addEventListener('keydown', clavier, true);

  // Bouton A de la manette tactile : valide le choix sélectionné
  function boutonA() {
    const i = choix.indexOf(document.activeElement);
    valider(choix[i >= 0 ? i : 0]);
  }
  document.addEventListener('bouton-a', boutonA);
}

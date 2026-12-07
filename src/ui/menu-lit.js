// Menu du lit : « Se reposer jusqu'à… ». Même navigation que le calque d'accueil :
// ↑ ↓ (ou Z S) pour choisir, Entrée / Espace / E pour valider, Échap pour annuler.
// Souris, doigt et bouton A de la manette marchent aussi.
// choisirReveil(scene, choix) → Promise : l'id du choix, ou null si annulé.

const calque = document.getElementById('ui');

export function choisirReveil(scene, choix) {
  return new Promise((resoudre) => {
    const el = document.createElement('div');
    el.className = 'menu-lit';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'menu-lit-titre');
    el.innerHTML = `
      <div class="menu-lit-boite">
        <h2 id="menu-lit-titre">Se reposer jusqu'à…</h2>
        <ul class="accueil-choix menu-lit-choix">
          ${choix.map((c) => `
            <li><button type="button" data-choix="${c.id}"${c.actuel ? ' aria-current="true"' : ''}>${c.label}
              <small>${c.detail}</small></button></li>`).join('')}
        </ul>
        <p class="menu-lit-aide">Échap : rester éveillé</p>
      </div>`;
    calque.appendChild(el);

    // Calé sur le canvas, au zoom courant (comme le dialogue et l'accueil)
    const placer = () => {
      const r = scene.game.canvas.getBoundingClientRect();
      calque.style.setProperty('--z', r.width / scene.scale.width);
      Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    };
    placer();
    window.addEventListener('resize', placer);

    const boutons = [...el.querySelectorAll('[data-choix]')];
    (boutons.find((b) => !b.hasAttribute('aria-current')) || boutons[0]).focus();
    boutons.forEach((b) => b.addEventListener('mouseenter', () => b.focus()));

    function fermer(id) {
      window.removeEventListener('resize', placer);
      document.removeEventListener('keydown', clavier, true);
      document.removeEventListener('bouton-a', boutonA);
      el.remove();
      resoudre(id);
    }

    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-choix]');
      if (b) fermer(b.dataset.choix);
      else if (e.target === el) fermer(null); // clic à côté de la boîte = annuler
    });

    // « true » = avant Phaser : le perso ne bouge pas pendant le menu
    function clavier(e) {
      const i = boutons.indexOf(document.activeElement);
      const k = e.key.toLowerCase();
      if (['arrowdown', 's', 'arrowup', 'z'].includes(k)) {
        const pas = (k === 'arrowdown' || k === 's') ? 1 : -1;
        boutons[(i + pas + boutons.length) % boutons.length].focus();
        e.preventDefault();
      } else if (['enter', ' ', 'e'].includes(k) && !e.repeat) {
        fermer(boutons[i >= 0 ? i : 0].dataset.choix);
        e.preventDefault();
      } else if (k === 'escape') {
        fermer(null);
        e.preventDefault();
      }
      e.stopPropagation();
    }
    document.addEventListener('keydown', clavier, true);

    function boutonA() {
      const i = boutons.indexOf(document.activeElement);
      fermer(boutons[i >= 0 ? i : 0].dataset.choix);
    }
    document.addEventListener('bouton-a', boutonA);
  });
}

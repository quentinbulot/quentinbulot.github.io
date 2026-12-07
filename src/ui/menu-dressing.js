// Menu du dressing : choisir une tenue. Même navigation que le menu du lit (menu-lit.js) :
// ↑ ↓ (ou Z S) pour choisir, Entrée / Espace / E pour valider, Échap pour fermer.
// Souris, doigt et bouton A de la manette marchent aussi.
// À droite : aperçu du perso dans la tenue sélectionnée (sa planche, pixels nets).
// choisirTenueMenu(scene, planches) → Promise (planches = { id: image de marche }) : l'id de la tenue, ou null si annulé.
import { TENUES, tenueActuelle } from '../systems/tenues.js';

const calque = document.getElementById('ui');
const sur = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function choisirTenueMenu(scene, planches) {
  return new Promise((resoudre) => {
    const actuelle = tenueActuelle();
    const el = document.createElement('div');
    el.className = 'menu-lit menu-dressing';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'menu-dressing-titre');
    el.innerHTML = `
      <div class="menu-lit-boite">
        <h2 id="menu-dressing-titre">Dressing</h2>
        <div class="dressing-corps">
          <ul class="accueil-choix menu-lit-choix">
            ${TENUES.map((t) => `
              <li><button type="button" data-choix="${t.id}"${t.id === actuelle ? ' aria-current="true"' : ''}>${sur(t.nom)}
                <small>${sur(t.detail)}</small></button></li>`).join('')}
          </ul>
          <canvas class="dressing-apercu" width="24" height="32" role="img" aria-label="Aperçu de la tenue"></canvas>
        </div>
        <p class="menu-lit-aide">Échap : refermer le dressing</p>
      </div>`;
    calque.appendChild(el);

    const placer = () => {
      const r = scene.game.canvas.getBoundingClientRect();
      calque.style.setProperty('--z', r.width / scene.scale.width);
      Object.assign(el.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    };
    placer();
    window.addEventListener('resize', placer);

    // Aperçu : 1re image de face de la planche de la tenue (case 24×32, en haut à gauche)
    const apercu = el.querySelector('.dressing-apercu');
    const ctx = apercu.getContext('2d');
    const montrer = (id) => {
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, 24, 32);
      if (planches[id]) ctx.drawImage(planches[id], 0, 0, 24, 32, 0, 0, 24, 32);
      apercu.setAttribute('aria-label', `Aperçu : tenue ${TENUES.find((t) => t.id === id)?.nom ?? ''}`);
    };

    const boutons = [...el.querySelectorAll('[data-choix]')];
    boutons.forEach((b) => {
      b.addEventListener('mouseenter', () => b.focus());
      b.addEventListener('focus', () => montrer(b.dataset.choix));
    });
    (boutons.find((b) => b.dataset.choix === actuelle) || boutons[0]).focus();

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

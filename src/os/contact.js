// Fenêtre Contact : un « nouveau message » prêt à écrire.
// « Envoyer » poste le message à mon API (server/routes/contact.js), qui me l'envoie par mail.
// Si l'API ne répond pas (endormie, hors ligne), on retombe sur mailto: (messagerie du visiteur).
// Données : content/contact.json
import contact from '../../content/contact.json';

// Adresse de l'API et état du réveil (ping lancé à l'ouverture de la page)
import { API, etatApi, attendreApi } from '../systems/api.js';

const sur = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function creerContact() {
  const racine = document.createElement('form');
  racine.className = 'contact';
  racine.innerHTML = `
    <p class="contact-intro">${sur(contact.intro)}</p>
    <div class="champ-ligne">
      <span class="etiquette">À</span>
      <span class="destinataire">${sur(contact.email)}</span>
      <button type="button" class="bouton-pixel copier">Copier</button>
    </div>
    <label class="champ-ligne">
      <span class="etiquette">De</span>
      <input name="email" type="email" placeholder="ton e-mail, pour que je te réponde" autocomplete="email" required>
    </label>
    <!-- Pot de miel : invisible pour les humains et les lecteurs d'écran, les robots le remplissent -->
    <input name="site" class="pot-de-miel" tabindex="-1" autocomplete="off" aria-hidden="true">
    <label class="champ-ligne">
      <span class="etiquette">Objet</span>
      <input name="objet" value="Stage de développement" autocomplete="off">
    </label>
    <label class="zone">
      <span class="lu">Message</span>
      <textarea name="message" rows="5" placeholder="Bonjour Quentin, …" required minlength="10" maxlength="5000"></textarea>
    </label>
    <div class="contact-actions">
      <a class="bouton-pixel lien-in" href="${contact.linkedin}" target="_blank" rel="noopener"><span class="objet-in" aria-hidden="true">in</span>LinkedIn<span class="lu"> (nouvel onglet)</span></a>
      ${contact.github ? `<a class="bouton-pixel" href="${contact.github}" target="_blank" rel="noopener">GitHub<span class="lu"> (nouvel onglet)</span></a>` : ''}
      <button type="submit" class="bouton-pixel jaune">Envoyer</button>
    </div>
    <p class="contact-info" aria-live="polite"></p>`;

  const info = racine.querySelector('.contact-info');

  // Copier l'adresse dans le presse-papiers (pratique si le visiteur n'a pas de logiciel de mail)
  racine.querySelector('.copier').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(contact.email);
      info.textContent = 'Adresse copiée !';
    } catch {
      info.textContent = contact.email; // repli : on l'affiche pour la sélectionner à la main
    }
  });

  // Secours : ouvrir le logiciel de mail du visiteur, message pré-rempli
  const ouvrirMailto = () => {
    const objet = encodeURIComponent(racine.objet.value);
    const corps = encodeURIComponent(racine.message.value);
    window.location.href = `mailto:${contact.email}?subject=${objet}&body=${corps}`;
  };
  const afficher = (texte, erreur = false) => {
    info.textContent = texte;
    info.classList.toggle('erreur', erreur);
  };

  // Envoyer = POST vers l'API ; mailto seulement si l'API est injoignable
  racine.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bouton = racine.querySelector('[type="submit"]');
    bouton.disabled = true;
    try {
      if (!API) throw new Error('API non configurée');
      // Le serveur se réveille encore (Render gratuit : ~1 min) : on prévient et on attend la fin du ping
      if (etatApi() === 'reveil') {
        afficher('Connexion au serveur… (quelques secondes)');
        if (!(await attendreApi())) throw new Error('API endormie');
      }
      afficher('Envoi…');
      const reponse = await fetch(`${API}/api/contact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: racine.email.value,
          objet: racine.objet.value,
          message: racine.message.value,
          site: racine.site.value,
        }),
        signal: AbortSignal.timeout(15000), // pas de réponse en 15 s → on considère l'API endormie
      });
      const donnees = await reponse.json();
      if (reponse.ok) {
        afficher('Message envoyé ✓ Je te réponds vite !');
        racine.message.value = '';
      } else {
        afficher(donnees.erreur, true); // 400 (champ invalide), 429 (trop d'envois), 502 (mail pas parti)
      }
    } catch {
      // Réseau coupé, API endormie ou absente : on passe par la messagerie du visiteur
      ouvrirMailto();
      afficher('Le serveur dort… Ta messagerie s\'ouvre à la place.');
    } finally {
      bouton.disabled = false;
    }
  });

  // Les touches tapées ici ne doivent pas faire bouger le perso ni fermer l'OS (sauf Échap)
  racine.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  return racine;
}

// Page admin (moi seul) : se connecter, puis ajouter / modifier / supprimer un projet.
// Parle à l'API : POST /api/admin/connexion, puis /api/projets avec le jeton.
import './admin.css';
import { API, reveillerApi } from '../systems/api.js';

const racine = document.getElementById('admin');
// Jeton gardé dans sessionStorage : fermer l'onglet = déconnecté
let jeton = sessionStorage.getItem('jeton');

// Échappe le texte avant de le mettre dans du HTML
const sur = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Adresse d'une image : chemin du site (assets/…) ou adresse complète (image rangée dans la base)
const adresse = (url) => (/^https?:/.test(url) ? url : import.meta.env.BASE_URL + url);

// Appel à l'API avec le jeton. Jeton expiré (401) → retour à l'écran de connexion.
async function appel(chemin, options = {}) {
  const reponse = await fetch(`${API}${chemin}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${jeton}`, ...options.headers },
  });
  if (reponse.status === 401 && chemin !== '/api/admin/connexion') {
    deconnecter('Session expirée, reconnecte-toi.');
    throw new Error('401');
  }
  const corps = reponse.status === 204 ? null : await reponse.json();
  if (!reponse.ok) throw new Error(corps?.erreur || 'Erreur du serveur.');
  return corps;
}

// Retour au jeu (index.html) : lien relatif, marche en local comme sur GitHub Pages
const LIEN_SITE = '<a class="bouton" href="./">Voir le site</a>';

// Petit gabarit de fenêtre pixel
const fenetre = (titre, contenu, { petite = false, boutons = '' } = {}) => `
  <section class="fenetre ${petite ? 'petite' : ''}">
    <header class="fenetre-titre"><h1>${titre}</h1>${boutons}</header>
    <div class="fenetre-corps">${contenu}</div>
  </section>`;

function deconnecter(message = '') {
  jeton = null;
  sessionStorage.removeItem('jeton');
  ecranConnexion(message);
}

// ---------- Écran 1 : connexion ----------
function ecranConnexion(message = '') {
  racine.innerHTML = fenetre('Espace admin', `
    <form class="fenetre-corps" style="padding:0">
      <label><span>Mot de passe</span><input type="password" name="mdp" autocomplete="current-password" required></label>
      <div class="actions"><button class="jaune">Entrer</button></div>
      <p class="info ${message ? 'erreur' : ''}" role="status">${sur(message)}</p>
    </form>`, { petite: true, boutons: LIEN_SITE });

  const form = racine.querySelector('form');
  const info = racine.querySelector('.info');
  form.mdp.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bouton = form.querySelector('button');
    bouton.disabled = true;
    info.className = 'info';
    info.textContent = 'Connexion au serveur…'; // Render peut mettre ~1 min à se réveiller
    try {
      await reveillerApi();
      const { jeton: j } = await appel('/api/admin/connexion', {
        method: 'POST', body: JSON.stringify({ motDePasse: form.mdp.value }),
      });
      jeton = j;
      sessionStorage.setItem('jeton', j);
      ecranListe();
    } catch (err) {
      info.className = 'info erreur';
      info.textContent = err.message === 'Failed to fetch' ? 'Serveur injoignable.' : err.message;
      bouton.disabled = false;
      form.mdp.select();
    }
  });
}

// ---------- Écran 2 : la liste des projets ----------
async function ecranListe(message = '') {
  racine.innerHTML = fenetre('Mes projets', '<p class="info">Chargement…</p>',
    { boutons: `${LIEN_SITE}<button class="deconnexion">Se déconnecter</button>` });
  racine.querySelector('.deconnexion').addEventListener('click', () => deconnecter());

  let projets;
  try {
    projets = await appel('/api/projets');
  } catch (err) {
    racine.querySelector('.info').className = 'info erreur';
    racine.querySelector('.info').textContent = err.message;
    return;
  }

  racine.querySelector('.fenetre-corps').innerHTML = `
    <div class="actions" style="justify-content:space-between">
      <p class="info">${sur(message)}</p>
      <button class="jaune nouveau">+ Nouveau projet</button>
    </div>
    <ul class="liste">
      ${projets.map((p) => `
        <li data-id="${sur(p.id)}">
          <span class="ordre">${p.ordre}</span>
          <span class="mini" style="background-image:url('${sur(p.visuel ? adresse(p.visuel) : '')}')"></span>
          <span class="titre">${sur(p.titre)}</span>
          <button class="modifier">Modifier</button>
          <button class="rouge supprimer">Supprimer</button>
        </li>`).join('')}
    </ul>`;

  racine.querySelector('.nouveau').addEventListener('click', () => ecranFormulaire());
  racine.querySelectorAll('.liste li').forEach((li) => {
    const p = projets.find((x) => x.id === li.dataset.id);
    li.querySelector('.modifier').addEventListener('click', () => ecranFormulaire(p));
    li.querySelector('.supprimer').addEventListener('click', async () => {
      if (!confirm(`Supprimer « ${p.titre} » ? C'est définitif.`)) return;
      try {
        await appel(`/api/projets/${encodeURIComponent(p.id)}`, { method: 'DELETE' });
        ecranListe(`« ${p.titre} » supprimé.`);
      } catch (err) {
        alert(err.message);
      }
    });
  });
}

// ---------- Écran 3 : formulaire (nouveau projet, ou modification si p est donné) ----------
function ecranFormulaire(p = null) {
  const liensTexte = (p?.liens || []).map((l) => `${l.label} | ${l.url ?? ''}`).join('\n');
  racine.innerHTML = fenetre(p ? `Modifier : ${sur(p.titre)}` : 'Nouveau projet', `
    <form class="fenetre-corps" style="padding:0" novalidate>
      <label><span>Titre</span><input name="titre" maxlength="80" value="${sur(p?.titre)}" required></label>
      <label><span>Accroche <small>(une phrase qui résume le projet)</small></span>
        <textarea name="accroche" maxlength="300" required>${sur(p?.accroche)}</textarea></label>
      <label><span>Ce que j'ai fait <small>(une réalisation par ligne)</small></span>
        <textarea name="realisations" rows="4">${sur(p?.realisations.join('\n'))}</textarea></label>
      <div class="deux">
        <label><span>Langages <small>(séparés par des virgules)</small></span>
          <input name="langages" value="${sur(p?.langages.join(', '))}" placeholder="JavaScript, PHP"></label>
        <label><span>Outils <small>(séparés par des virgules)</small></span>
          <input name="outils" value="${sur(p?.outils.join(', '))}" placeholder="Figma, Git"></label>
      </div>
      <label><span>Liens <small>(un par ligne : Nom | https://adresse)</small></span>
        <textarea name="liens" rows="2" placeholder="Voir le site | https://…">${sur(liensTexte)}</textarea></label>
      <div class="image">
        <span class="apercu" style="background-image:url('${sur(p?.visuel ? adresse(p.visuel) : '')}')"></span>
        <div class="image-actions">
          <span>Capture du projet <small>(PNG, JPEG ou WebP ; réduite toute seule si trop lourde)</small></span>
          <label class="bouton">Choisir une image
            <input type="file" name="image" accept="image/png,image/jpeg,image/webp" class="cache"></label>
          ${p?.visuel ? '<button type="button" class="retirer">Retirer l\'image</button>' : ''}
        </div>
      </div>
      <p class="info" role="status"></p>
      <div class="actions">
        <button type="button" class="annuler">Annuler</button>
        <button class="jaune">${p ? 'Enregistrer' : 'Ajouter le projet'}</button>
      </div>
    </form>`);

  const form = racine.querySelector('form');
  const info = racine.querySelector('.info');
  const apercu = racine.querySelector('.apercu');
  let image; // undefined = ne pas toucher ; null = retirer ; texte data:… = nouvelle image
  form.titre.focus();

  form.image.addEventListener('change', async () => {
    const fichier = form.image.files[0];
    if (!fichier) return;
    info.className = 'info';
    info.textContent = 'Préparation de l\'image…';
    try {
      image = await preparerImage(fichier);
      apercu.style.backgroundImage = `url('${image}')`;
      info.textContent = `Image prête (${Math.round((image.length * 3) / 4 / 1024)} Ko).`;
    } catch (err) {
      info.className = 'info erreur';
      info.textContent = err.message;
    }
  });
  racine.querySelector('.retirer')?.addEventListener('click', () => {
    image = null;
    apercu.style.backgroundImage = '';
    info.className = 'info';
    info.textContent = 'L\'image sera retirée à l\'enregistrement.';
  });
  racine.querySelector('.annuler').addEventListener('click', () => ecranListe());

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    // Textes du formulaire → le format attendu par l'API (mêmes champs que content/projets/*.json)
    const lignes = (t) => t.split('\n').map((x) => x.trim()).filter(Boolean);
    const virgules = (t) => t.split(',').map((x) => x.trim()).filter(Boolean);
    const donnees = {
      titre: form.titre.value,
      accroche: form.accroche.value,
      realisations: lignes(form.realisations.value),
      langages: virgules(form.langages.value),
      outils: virgules(form.outils.value),
      liens: lignes(form.liens.value).map((l) => {
        const [label, url = ''] = l.split('|').map((x) => x.trim());
        return { label, url: url || null }; // pas d'adresse = lien « bientôt » (non affiché)
      }),
      ...(image !== undefined ? { image } : {}),
    };

    const bouton = form.querySelector('button.jaune');
    bouton.disabled = true;
    info.className = 'info';
    info.textContent = 'Enregistrement…';
    try {
      const chemin = p ? `/api/projets/${encodeURIComponent(p.id)}` : '/api/projets';
      const resultat = await appel(chemin, { method: p ? 'PUT' : 'POST', body: JSON.stringify(donnees) });
      ecranListe(`« ${resultat.titre} » enregistré.`);
    } catch (err) {
      info.className = 'info erreur';
      info.textContent = err.message; // message clair renvoyé par validation.js
      bouton.disabled = false;
    }
  });
}

// Image → texte « data:image/…;base64,… » de 300 Ko max.
// Si elle est trop lourde, on la redessine plus petite dans un <canvas> et on la recompresse en WebP.
const IMAGE_MAX = 300 * 1024;
async function preparerImage(fichier) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type)) {
    throw new Error('Seulement PNG, JPEG ou WebP.');
  }
  if (fichier.size <= IMAGE_MAX) return lireEnTexte(fichier);

  const bitmap = await createImageBitmap(fichier);
  let largeur = Math.min(bitmap.width, 1280); // assez grand pour la fiche du projet
  let qualite = 0.85;
  for (let essai = 0; essai < 8; essai++) {
    const canvas = document.createElement('canvas');
    canvas.width = largeur;
    canvas.height = Math.round((bitmap.height * largeur) / bitmap.width);
    canvas.getContext('2d').drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', qualite));
    if (blob.size <= IMAGE_MAX) return lireEnTexte(blob);
    largeur = Math.round(largeur * 0.8); // encore trop lourde : plus petite et un peu plus compressée
    qualite = Math.max(0.6, qualite - 0.05);
  }
  throw new Error('Image impossible à réduire sous 300 Ko.');
}
const lireEnTexte = (blob) => new Promise((ok, erreur) => {
  const lecteur = new FileReader();
  lecteur.onload = () => ok(lecteur.result);
  lecteur.onerror = () => erreur(new Error('Image illisible.'));
  lecteur.readAsDataURL(blob);
});

// Démarrage : déjà connecté dans cet onglet → la liste ; sinon → le mot de passe
if (!API) racine.innerHTML = fenetre('Espace admin', '<p class="info erreur">VITE_API_URL manquante dans .env.development.</p>', { petite: true });
else if (jeton) ecranListe();
else ecranConnexion();

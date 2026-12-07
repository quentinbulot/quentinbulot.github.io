import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const SITE = 'https://quentinbulot.github.io/';
const lire = (fichier) => JSON.parse(fs.readFileSync(path.resolve('content', fichier), 'utf8'));
// Échappe le texte des JSON avant de l'écrire dans le HTML
const sur = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// SEO : Google ne lit pas le canvas du jeu. Ce plugin écrit dans index.html, à chaque build,
// une version texte du contenu de l'OS (même source : content/), lisible par Google et les
// lecteurs d'écran, + les données structurées JSON-LD. Rien à recopier à la main.
function contenuSEO() {
  return {
    name: 'contenu-seo',
    transformIndexHtml: {
      order: 'pre',
      handler(html, { filename }) {
        if (!filename.endsWith('index.html')) return html; // pas sur admin.html
        const moi = lire('moi.json');
        const contact = lire('contact.json');
        const competences = lire('competences.json');
        const projets = fs.readdirSync(path.resolve('content/projets'))
          .filter((f) => f.endsWith('.json'))
          .map((f) => lire(`projets/${f}`))
          .sort((a, b) => a.ordre - b.ordre);

        // Un lien interne (assets/…) devient absolu ; un lien externe reste tel quel
        const url = (u) => (/^https?:/.test(u) ? u : SITE + u);
        const texte = `
    <section class="lu" aria-label="Version texte du portfolio">
      <h1>Quentin Bulot, développeur web back-end</h1>
      <p>${sur(moi.texte)}</p>
      <h2>Mes projets</h2>
      ${projets.map((p) => `<article>
        <h3>${sur(p.titre)}</h3>
        <p>${sur(p.accroche)}</p>
        <ul>${p.realisations.map((r) => `<li>${sur(r)}</li>`).join('')}</ul>
        <p>${sur([...p.langages, ...p.outils].join(', '))}</p>
        ${(p.liens || []).filter((l) => l.url).map((l) => `<a href="${sur(url(l.url))}">${sur(l.label)} : ${sur(p.titre)}</a>`).join(' ')}
      </article>`).join('\n      ')}
      <h2>Compétences</h2>
      <ul>${competences.groupes.map((g) => `<li>${sur(g.nom)} : ${sur(g.elements.join(', '))}</li>`).join('')}</ul>
      <h2>Formation</h2>
      <ul>${moi.formation.map((f) => `<li>${sur(f.intitule)}, ${sur(f.lieu)}</li>`).join('')}</ul>
      <h2>Contact</h2>
      <p><a href="${sur(contact.linkedin)}">LinkedIn</a> · <a href="${sur(contact.github)}">GitHub</a> · <a href="${SITE}${sur(moi.cv_pdf)}">CV (PDF)</a></p>
    </section>`;

        // Données structurées : dit à Google « cette page est le profil de la personne Quentin Bulot »
        const jsonld = {
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          url: SITE,
          mainEntity: {
            '@type': 'Person',
            name: 'Quentin Bulot',
            url: SITE,
            image: SITE + 'og-image.png',
            jobTitle: 'Développeur web back-end (étudiant)',
            description: 'Étudiant en BUT MMI, je cherche un stage de développement web back-end à Caen.',
            alumniOf: moi.formation.map((f) => ({ '@type': 'EducationalOrganization', name: f.lieu })),
            address: { '@type': 'PostalAddress', addressRegion: 'Normandie', addressCountry: 'FR' },
            knowsAbout: competences.groupes.filter((g) => g.nom !== 'Savoir-être').flatMap((g) => g.elements),
            sameAs: [contact.linkedin, contact.github],
          },
        };
        // </ échappé : le JSON ne peut pas fermer la balise <script> par accident
        const script = `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, '\\u003c')}</script>`;

        return html
          .replace('<!--seo-texte-->', texte)
          .replace('<!--seo-jsonld-->', script);
      },
    },
  };
}

// Sécurité : CSP (Content Security Policy) = la liste de ce que le navigateur a le droit de charger.
// Si du code était injecté malgré l'échappement, il ne s'exécuterait pas (scripts autorisés : les miens seulement).
// Ajoutée AU BUILD seulement : en dev, Vite injecte ses propres scripts et la CSP le bloquerait.
// Limite de la balise <meta> : frame-ancestors (anti-iframe) n'y marche pas, GitHub Pages ne permet pas les en-têtes.
function csp() {
  let api = '';
  return {
    name: 'csp',
    apply: 'build',
    configResolved(config) {
      api = config.env.VITE_API_URL || ''; // ex. https://quentin-api.onrender.com
    },
    transformIndexHtml(html) {
      const regles = [
        "default-src 'self'",                       // par défaut : rien d'autre que mon site
        "script-src 'self'",                        // aucun script inline ni venu d'ailleurs
        "style-src 'self' 'unsafe-inline'",         // styles inline (style="…") utilisés par l'OS
        `img-src 'self' data: blob: ${api}`,        // captures rangées dans la base (API)
        `connect-src 'self' ${api}`,                // fetch : uniquement mon API
        "media-src 'self' blob: data:",             // sons
        "font-src 'self' data:",
        "object-src 'none'",                        // pas de Flash/plugins
        "base-uri 'self'",                          // empêche de détourner les chemins relatifs
        "form-action 'self'",
      ].map((r) => r.trim());
      const balise = `<meta http-equiv="Content-Security-Policy" content="${regles.join('; ')}" />`;
      return html.replace('<meta charset="UTF-8" />', `<meta charset="UTF-8" />\n  ${balise}`); // juste après charset : avant tout script ou style
    },
  };
}

export default defineConfig({
  // Chemins relatifs : le build marchera aussi dans un sous-dossier (GitHub Pages)
  base: './',
  plugins: [contenuSEO(), csp()],
  server: { open: true }, // ouvre le navigateur au lancement de npm run dev
  build: {
    // 2 pages : le jeu (index.html) et l'espace admin (admin.html, sans lien depuis le jeu)
    rolldownOptions: {
      input: { jeu: 'index.html', admin: 'admin.html' },
    },
  },
});

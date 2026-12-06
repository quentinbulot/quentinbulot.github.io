// Recopie la base Neon dans content/projets/ : la copie de secours que le jeu affiche quand l'API dort.
// À lancer (dans server/) AVANT CHAQUE MISE EN LIGNE : npm run db:exporter
import fs from 'node:fs';
import path from 'node:path';
import { pool } from '../db.js';

const RACINE = path.join(import.meta.dirname, '..', '..');
const DOSSIER = path.join(RACINE, 'content', 'projets');
const IMAGES = path.join(RACINE, 'public', 'assets', 'projets');
const EXTENSION = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };

const { rows } = await pool.query('SELECT * FROM projets ORDER BY ordre');
await pool.end();

// Sécurité : une base vide ne doit pas effacer toute la copie de secours
if (!rows.length) {
  console.log('La base est vide : rien n\'est modifié.');
  process.exit(1);
}

for (const p of rows) {
  let visuel = p.visuel;
  // Image rangée dans la base → fichier dans public/assets/projets/ (servi par GitHub Pages)
  if (p.image) {
    visuel = `assets/projets/${p.id}.${EXTENSION[p.image_type] || 'png'}`;
    fs.writeFileSync(path.join(RACINE, 'public', visuel), p.image);
  }
  // Mêmes champs, dans le même ordre, que les fichiers écrits à la main
  const projet = {
    id: p.id,
    ordre: p.ordre,
    titre: p.titre,
    accroche: p.accroche,
    realisations: p.realisations,
    langages: p.langages,
    outils: p.outils,
    liens: p.liens.map(({ label, url, info }) => ({ label, url, ...(info ? { info } : {}) })),
    visuel,
  };
  fs.writeFileSync(path.join(DOSSIER, `${p.id}.json`), JSON.stringify(projet, null, 2) + '\n');
  console.log(`✓ ${p.id}`);
}

// Projets supprimés dans l'admin → on retire aussi leur fichier JSON
const ids = new Set(rows.map((p) => p.id));
for (const nom of fs.readdirSync(DOSSIER)) {
  if (nom.endsWith('.json') && !ids.has(nom.slice(0, -5))) {
    fs.unlinkSync(path.join(DOSSIER, nom));
    console.log(`✗ ${nom} supprimé (n'est plus dans la base)`);
  }
}
console.log(`${rows.length} projets copiés dans content/projets/. Pense à vérifier le jeu, puis à publier.`);

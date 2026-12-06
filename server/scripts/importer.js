// Crée la table et y copie les projets de content/projets/*.json.
// Lancement (dans server/) : npm run db:importer
// On peut le relancer sans risque : un projet déjà présent est mis à jour, pas dupliqué.
import fs from 'node:fs';
import path from 'node:path';
import { pool } from '../db.js';

const SCHEMA = path.join(import.meta.dirname, '..', 'db', 'schema.sql');
const DOSSIER = path.join(import.meta.dirname, '..', '..', 'content', 'projets');

// 1. La table (CREATE TABLE IF NOT EXISTS : ne fait rien si elle existe déjà)
await pool.query(fs.readFileSync(SCHEMA, 'utf8'));

// 2. Chaque fichier JSON → une ligne
const fichiers = fs.readdirSync(DOSSIER).filter((nom) => nom.endsWith('.json'));
for (const nom of fichiers) {
  const p = JSON.parse(fs.readFileSync(path.join(DOSSIER, nom), 'utf8'));
  // $1, $2… = paramètres : pg les envoie à part, jamais collés dans le SQL (pas d'injection SQL)
  await pool.query(
    `INSERT INTO projets (id, ordre, titre, accroche, realisations, langages, outils, liens, visuel)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO UPDATE SET                -- déjà là ? on le met à jour
       ordre = $2, titre = $3, accroche = $4, realisations = $5,
       langages = $6, outils = $7, liens = $8, visuel = $9`,
    [p.id, p.ordre, p.titre, p.accroche, p.realisations, p.langages, p.outils,
     JSON.stringify(p.liens), p.visuel], // JSONB attend du texte JSON
  );
  console.log(`✓ ${p.id}`);
}

const { rows } = await pool.query('SELECT count(*) AS total FROM projets');
console.log(`${rows[0].total} projets dans la base.`);
await pool.end(); // ferme les connexions, sinon le script ne s'arrête pas

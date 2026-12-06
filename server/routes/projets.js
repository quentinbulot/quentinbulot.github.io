// Routes /api/projets : lecture pour tout le monde, ajout / modification / suppression pour l'admin.
// Source : la base Neon (PostgreSQL), remplie au départ par scripts/importer.js depuis content/projets/.
// Si la base ne répond pas, l'erreur part en 500 (gestionnaire d'index.js) et le front garde content/.
import { Router } from 'express';
import { pool } from '../db.js';
import { exigerAdmin } from '../auth.js';
import { validerProjet, identifiant } from '../validation.js';

// Les colonnes envoyées au front (+ a_image : vrai si une capture est rangée dans la base)
const CHAMPS = 'id, ordre, titre, accroche, realisations, langages, outils, liens, visuel, image IS NOT NULL AS a_image';

// Si le projet a une image dans la base, « visuel » devient l'adresse complète de GET /:id/image
function pourLeFront(ligne, req) {
  const { a_image, ...projet } = ligne;
  if (a_image) projet.visuel = `${req.protocol}://${req.get('host')}/api/projets/${projet.id}/image`;
  return projet;
}

const router = Router();

// ---------- Lecture (tout le monde) ----------

// GET /api/projets → tous les projets, triés par « ordre »
router.get('/', async (req, res) => {
  const { rows } = await pool.query(`SELECT ${CHAMPS} FROM projets ORDER BY ordre`);
  res.json(rows.map((ligne) => pourLeFront(ligne, req)));
});

// GET /api/projets/:id → un seul projet (ex. /api/projets/sportvision)
router.get('/:id', async (req, res) => {
  // $1 = paramètre envoyé à part : jamais collé dans le SQL (pas d'injection SQL)
  const { rows } = await pool.query(`SELECT ${CHAMPS} FROM projets WHERE id = $1`, [req.params.id]);
  if (!rows.length) return res.status(404).json({ erreur: 'Projet introuvable' });
  res.json(pourLeFront(rows[0], req));
});

// GET /api/projets/:id/image → le fichier image rangé dans la base
router.get('/:id/image', async (req, res) => {
  const { rows } = await pool.query('SELECT image, image_type FROM projets WHERE id = $1', [req.params.id]);
  if (!rows[0]?.image) return res.status(404).json({ erreur: 'Image introuvable' });
  res.set('Cache-Control', 'public, max-age=300'); // le navigateur la garde 5 min
  res.type(rows[0].image_type).send(rows[0].image);
});

// ---------- Écriture (admin seulement : exigerAdmin vérifie le jeton avant) ----------

// POST /api/projets → ajoute un projet, placé en dernier
router.post('/', exigerAdmin, async (req, res) => {
  const { erreur, projet: p } = validerProjet(req.body);
  if (erreur) return res.status(400).json({ erreur });

  const id = identifiant(p.titre);
  if (!id) return res.status(400).json({ erreur: 'Le titre doit contenir au moins une lettre ou un chiffre.' });

  const { rows } = await pool.query(
    `INSERT INTO projets (id, ordre, titre, accroche, realisations, langages, outils, liens, image, image_type)
     VALUES ($1, (SELECT COALESCE(MAX(ordre), 0) + 1 FROM projets), $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING            -- même identifiant déjà pris : on n'écrase rien
     RETURNING ${CHAMPS}`,
    [id, p.titre, p.accroche, p.realisations, p.langages, p.outils, JSON.stringify(p.liens),
     p.image?.octets ?? null, p.image?.type ?? null],
  );
  if (!rows.length) return res.status(409).json({ erreur: 'Un projet porte déjà ce titre.' });
  res.status(201).json(pourLeFront(rows[0], req)); // 201 = créé
});

// PUT /api/projets/:id → remplace les textes du projet ; l'image ne change que si « image » est envoyée
router.put('/:id', exigerAdmin, async (req, res) => {
  const { erreur, projet: p } = validerProjet(req.body);
  if (erreur) return res.status(400).json({ erreur });

  const changerImage = p.image !== undefined; // undefined = garder l'image actuelle
  const { rows } = await pool.query(
    `UPDATE projets SET titre = $2, accroche = $3, realisations = $4, langages = $5, outils = $6, liens = $7,
       image      = CASE WHEN $8 THEN $9::bytea ELSE image END,
       image_type = CASE WHEN $8 THEN $10       ELSE image_type END
     WHERE id = $1
     RETURNING ${CHAMPS}`,
    [req.params.id, p.titre, p.accroche, p.realisations, p.langages, p.outils, JSON.stringify(p.liens),
     changerImage, p.image?.octets ?? null, p.image?.type ?? null],
  );
  if (!rows.length) return res.status(404).json({ erreur: 'Projet introuvable' });
  res.json(pourLeFront(rows[0], req));
});

// DELETE /api/projets/:id → supprime le projet
router.delete('/:id', exigerAdmin, async (req, res) => {
  const { rowCount } = await pool.query('DELETE FROM projets WHERE id = $1', [req.params.id]);
  if (!rowCount) return res.status(404).json({ erreur: 'Projet introuvable' });
  res.status(204).end(); // 204 = fait, rien à renvoyer
});

export default router;

// Routes /api/admin : connexion de l'admin (moi seul).
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { motDePasseCorrect, creerJeton, exigerAdmin } from '../auth.js';

const router = Router();

// Contre les essais en série : 5 tentatives max par quart d'heure et par IP, sinon 429
const limite = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true, // seuls les essais ratés comptent
  message: { erreur: 'Trop d\'essais, réessaie dans 15 minutes.' },
});

// POST /api/admin/connexion  { motDePasse } → { jeton }
router.post('/connexion', limite, (req, res) => {
  if (!process.env.ADMIN_HASH || !process.env.JWT_SECRET) {
    return res.status(503).json({ erreur: 'Espace admin pas encore configuré.' });
  }
  if (!motDePasseCorrect(req.body?.motDePasse)) {
    return res.status(401).json({ erreur: 'Mot de passe incorrect.' });
  }
  res.json({ jeton: creerJeton() });
});

// GET /api/admin/moi → répond seulement avec un jeton valable (sert à tester le garde)
router.get('/moi', exigerAdmin, (req, res) => {
  res.json({ connecte: true });
});

export default router;

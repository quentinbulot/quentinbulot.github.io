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

// Filet n°2 (après le filet par IP, pour qu'une seule IP bloquée ne le remplisse pas), indépendant de l'IP : 20 essais ratés par heure pour TOUT le monde réuni.
// Un attaquant qui change d'IP à chaque essai est bloqué quand même (au pire, moi aussi pendant 1 h).
const limiteGlobale = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  keyGenerator: () => 'tous', // même « clé » pour chaque requête = un seul compteur partagé
  message: { erreur: 'Trop d\'essais sur l\'espace admin, réessaie dans une heure.' },
});

// POST /api/admin/connexion  { motDePasse } → { jeton }
router.post('/connexion', limite, limiteGlobale, (req, res) => {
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

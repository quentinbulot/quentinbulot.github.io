// Outils de connexion admin : vérifier le mot de passe, créer et contrôler le jeton (JWT).
import { scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';

const DUREE = '2h'; // après 2 h, il faut se reconnecter

// Compare le mot de passe tapé à l'empreinte de .env (ADMIN_HASH = sel:empreinte)
export function motDePasseCorrect(mdp) {
  const [sel, empreinte] = (process.env.ADMIN_HASH || '').split(':');
  if (!sel || !empreinte || typeof mdp !== 'string') return false;
  const attendu = Buffer.from(empreinte, 'hex');
  const tape = scryptSync(mdp, sel, attendu.length); // même calcul que scripts/mot-de-passe.js
  // timingSafeEqual : met toujours le même temps, pour ne rien révéler sur le mot de passe
  return timingSafeEqual(tape, attendu);
}

// Jeton signé avec JWT_SECRET : impossible à fabriquer ou modifier sans la clé
export const creerJeton = () => jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, { algorithm: 'HS256', expiresIn: DUREE });

// Middleware « garde » : à placer devant une route pour la réserver à l'admin.
// Le navigateur envoie l'en-tête  Authorization: Bearer <jeton>
export function exigerAdmin(req, res, next) {
  const jeton = (req.get('Authorization') || '').replace(/^Bearer /, '');
  try {
    // algorithms : on n'accepte QUE l'algorithme qui a signé nos jetons (pas de jeton « alg: none » ou autre)
    jwt.verify(jeton, process.env.JWT_SECRET, { algorithms: ['HS256'] }); // lève une erreur si faux ou expiré
    next(); // jeton valable : on passe à la route
  } catch {
    res.status(401).json({ erreur: 'Connexion requise.' });
  }
}

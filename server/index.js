// API du portfolio (Express 5). Lancement : npm run dev (redémarre à chaque modif)
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import projets from './routes/projets.js';
import contact from './routes/contact.js';
import admin from './routes/admin.js';

const app = express();
// Render fournit le port dans la variable d'environnement PORT ; en local : 3000
const PORT = process.env.PORT || 3000;
const DEMARRAGE = Date.now(); // pour savoir depuis quand le serveur est réveillé

// Sur Render, les requêtes passent par un proxy : on lui fait confiance pour connaître la vraie IP du visiteur
// (sinon la limite de 3 messages/heure s'appliquerait à tout le monde d'un coup)
app.set('trust proxy', 1);

// helmet : ajoute d'un coup les en-têtes de sécurité conseillés (nosniff, HSTS, CSP, anti-iframe…)
// et retire « X-Powered-By: Express » (inutile de dire à un attaquant ce qui tourne derrière).
// cross-origin : les captures des projets (/api/projets/:id/image) doivent pouvoir s'afficher
// sur quentinbulot.github.io, qui est une autre origine que l'API.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

// CORS : le navigateur bloque les appels d'une autre origine (ex. jeu sur :5173 → API sur :3000)
// sauf si l'API autorise cette origine. Liste dans .env : ORIGINES=http://localhost:5173,https://…
const ORIGINES = (process.env.ORIGINES || 'http://localhost:5173').split(',').map((o) => o.trim()); // trim : tolère « a, b »
app.use(cors({ origin: ORIGINES }));

// Middleware : lit le corps JSON des requêtes POST (pour /api/contact)
// limit 500kb : une capture de 300 Ko encodée en base64 pèse ~400 Ko (défaut d'Express : 100 Ko)
app.use(express.json({ limit: '500kb' }));

// Santé : le jeu la « ping » dès l'ouverture de la page pour réveiller Render
app.get('/api/sante', (req, res) => {
  res.json({
    statut: 'ok',
    depuis: Math.round((Date.now() - DEMARRAGE) / 1000), // secondes depuis le réveil
  });
});

// Projets : toutes les URL qui commencent par /api/projets vont dans routes/projets.js
app.use('/api/projets', projets);
// Contact : POST /api/contact → routes/contact.js
app.use('/api/contact', contact);
// Admin (moi seul) : connexion → routes/admin.js
app.use('/api/admin', admin);

// Toute autre route : 404 en JSON (pas la page HTML par défaut d'Express)
app.use((req, res) => {
  res.status(404).json({ erreur: 'Route introuvable' });
});

// Gestion d'erreurs : 4 paramètres = Express sait que c'est le « filet » des erreurs.
// En Express 5, une erreur dans une route async arrive ici toute seule.
app.use((err, req, res, next) => {
  console.error(err);
  // 4xx = la requête est fautive (ex. JSON mal formé) ; sinon 500, sans détail technique pour le visiteur
  const statut = err.status || 500;
  res.status(statut).json({ erreur: statut < 500 ? 'Requête invalide' : 'Erreur interne du serveur' });
});

app.listen(PORT, (err) => {
  // Express 5 passe l'erreur ici (ex. EADDRINUSE : le port 3000 est déjà pris par un autre serveur)
  if (err) throw err;
  console.log(`API prête sur http://localhost:${PORT}`);
});

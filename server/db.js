// Connexion à la base Neon (PostgreSQL). Un « pool » garde quelques connexions ouvertes
// et les prête à chaque requête : plus rapide que se reconnecter à chaque fois.
import pg from 'pg';

if (!process.env.DATABASE_URL) {
  // Sans adresse, on le dit clairement au lieu d'une erreur obscure plus loin
  console.warn('DATABASE_URL absente de server/.env : la base de données est injoignable.');
}

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL, // secret : uniquement dans server/.env
  max: 5, // offre gratuite : peu de connexions suffisent
});

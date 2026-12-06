// Lien avec mon API (server/). Render gratuit endort le serveur après 15 min sans visite,
// et il met ~1 min à se réveiller. Donc on le « réveille » dès l'ouverture de la page :
// le temps que le visiteur lise l'accueil et marche jusqu'au PC, il est prêt.
// Rien n'est affiché ici : si l'API dort, le site marche quand même avec content/.

// Adresse de l'API : .env.development en local (Vite ne garde que les variables VITE_…)
export const API = import.meta.env.VITE_API_URL;

let etat = 'inconnu'; // 'inconnu' → 'reveil' (ping en cours) → 'ok' ou 'dort'
let ping = null;      // la promesse du ping, partagée par tous ceux qui attendent

// Lance le ping une seule fois, même si on l'appelle plusieurs fois
export function reveillerApi() {
  if (ping) return ping;
  if (!API) {
    etat = 'dort'; // pas d'adresse configurée : on reste sur content/
    return (ping = Promise.resolve(false));
  }
  etat = 'reveil';
  ping = fetch(`${API}/api/sante`, { signal: AbortSignal.timeout(70_000) }) // 70 s : réveil de Render
    .then((r) => r.ok)
    .catch(() => false) // réseau coupé, serveur absent ou trop long
    .then((reveillee) => {
      etat = reveillee ? 'ok' : 'dort';
      return reveillee;
    });
  return ping;
}

// L'état actuel, sans attendre (ex. pour choisir le message à afficher)
export const etatApi = () => etat;

// Attend la fin du ping : true si l'API répond, false sinon
export const attendreApi = () => reveillerApi();

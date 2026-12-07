// Vérifie un projet envoyé par la page admin. On ne fait JAMAIS confiance au navigateur :
// même si c'est moi, une erreur de saisie ne doit pas casser la base ou l'affichage.
// Renvoie { erreur } si quelque chose ne va pas, sinon { projet } avec des données propres.

const IMAGE_MAX = 300 * 1024; // 300 Ko
const TYPES_IMAGE = ['image/png', 'image/jpeg', 'image/webp'];

// Le type annoncé (« data:image/png… ») se falsifie facilement : on lit aussi les premiers octets
// du fichier, sa « signature », qui dit ce qu'il est vraiment.
function vraieImage(octets, type) {
  const debut = (n, a = 0) => octets.subarray(a, a + n).toString('latin1');
  if (type === 'image/png') return debut(8) === '\x89PNG\r\n\x1a\n';
  if (type === 'image/jpeg') return debut(3) === '\xff\xd8\xff';
  if (type === 'image/webp') return debut(4) === 'RIFF' && debut(4, 8) === 'WEBP';
  return false;
}

const texte = (v, max) => typeof v === 'string' && v.trim().length > 0 && v.length <= max;
// Liste de textes : au plus 20 éléments, chacun non vide et pas trop long
const listeTextes = (v) => Array.isArray(v) && v.length <= 20 && v.every((t) => texte(t, 200));

// Adresse sûre : chemin interne simple (assets/…) ou vraie URL en https, sans guillemet, chevron ni espace
// (ces caractères permettraient de sortir de href="…" et d'injecter du code dans la page)
function urlSure(u) {
  if (!texte(u, 300) || /["'<>\s\\]/.test(u)) return false;
  if (/^assets\/[\w\-./]+$/.test(u) && !u.includes('..')) return true;
  try {
    return new URL(u).protocol === 'https:'; // new URL lève une erreur si l'adresse est mal formée
  } catch {
    return false;
  }
}

// Un lien : { label, url, info? }. url peut être null (ex. « Code source » pas encore publié)
const lienValide = (l) =>
  l && texte(l.label, 40) &&
  (l.url === null || urlSure(l.url)) &&
  (l.info === undefined || texte(l.info, 150));

export function validerProjet(corps) {
  const { titre, accroche, realisations = [], langages = [], outils = [], liens = [], image } = corps ?? {};

  if (!texte(titre, 80)) return { erreur: 'Le titre est obligatoire (80 caractères max).' };
  if (!texte(accroche, 300)) return { erreur: "L'accroche est obligatoire (300 caractères max)." };
  if (!listeTextes(realisations)) return { erreur: 'Réalisations : 20 lignes max, 200 caractères chacune.' };
  if (!listeTextes(langages)) return { erreur: 'Langages : 20 max, 200 caractères chacun.' };
  if (!listeTextes(outils)) return { erreur: 'Outils : 20 max, 200 caractères chacun.' };
  if (!Array.isArray(liens) || liens.length > 5 || !liens.every(lienValide)) {
    return { erreur: 'Liens : 5 max, chacun avec un nom et une adresse en https://.' };
  }

  const projet = {
    titre: titre.trim(),
    accroche: accroche.trim(),
    realisations: realisations.map((t) => t.trim()),
    langages: langages.map((t) => t.trim()),
    outils: outils.map((t) => t.trim()),
    liens: liens.map(({ label, url, info }) => ({ label: label.trim(), url, ...(info ? { info: info.trim() } : {}) })),
  };

  // image : absente = on ne touche pas à l'image actuelle ; null = on la retire ;
  // texte « data:image/png;base64,… » (ce que donne le navigateur) = nouvelle image
  if (image === null) projet.image = null;
  else if (image !== undefined) {
    const morceaux = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/.exec(String(image));
    if (!morceaux || !TYPES_IMAGE.includes(morceaux[1])) {
      return { erreur: 'Image : seulement PNG, JPEG ou WebP.' };
    }
    const octets = Buffer.from(morceaux[2], 'base64'); // base64 (texte) → octets du fichier
    if (octets.length > IMAGE_MAX) return { erreur: 'Image trop lourde : 300 Ko max.' };
    if (!vraieImage(octets, morceaux[1])) return { erreur: "Ce fichier n'est pas une vraie image PNG, JPEG ou WebP." };
    projet.image = { octets, type: morceaux[1] };
  }

  return { projet };
}

// « L'Atelier du Chêne ! » → « l-atelier-du-chene » (sert d'identifiant et d'adresse)
export const identifiant = (titre) =>
  titre.normalize('NFD').replace(/[̀-ͯ]/g, '') // enlève les accents
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50);

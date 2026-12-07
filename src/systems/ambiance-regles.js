// Règles des ambiances : quelle saison, quel créneau horaire, quelle image.
// Fichier « pur » : pas de Phaser, pas de window → testable avec node --test (tests/ambiance.test.js).
// La partie qui vit dans la page (horloge, abonnés, URL de debug) est dans ambiance.js.

// ---------- Saisons ----------
// Une période = un thème actif entre deux dates (incluses). Pour ajouter une saison,
// il suffit d'ajouter une ligne ici (+ ses images chambre-<theme>-*.png et ses décos d'OS).
// Une période peut passer le 1er janvier (ex. debut 20/12, fin 06/01).
// La première période qui correspond gagne : mettre les plus précises en premier.
export const PERIODES = [
  { theme: 'noel', debut: { mois: 12, jour: 1 }, fin: { mois: 12, jour: 31 } },
  // { theme: 'halloween', debut: { mois: 10, jour: 20 }, fin: { mois: 10, jour: 31 } },
  // { theme: 'ete', debut: { mois: 6, jour: 21 }, fin: { mois: 9, jour: 22 } },
];
export const THEME_DEFAUT = 'default';

// Thème de la date donnée (heure locale du visiteur)
export function themePour(date, periodes = PERIODES) {
  const jour = (date.getMonth() + 1) * 100 + date.getDate(); // 7 déc → 1207
  const p = periodes.find(({ debut, fin }) => {
    const d = debut.mois * 100 + debut.jour;
    const f = fin.mois * 100 + fin.jour;
    return d <= f ? jour >= d && jour <= f : jour >= d || jour <= f; // d > f : passe le Nouvel An
  });
  return p ? p.theme : THEME_DEFAUT;
}

// ---------- Créneaux horaires ----------
// Intervalles semi-ouverts [debut, fin[ en heures. debut > fin = passe minuit.
// heureLit = l'heure où l'on se réveille en choisissant ce créneau dans le menu du lit.
export const CRENEAUX = [
  { id: '7h_11h', debut: 7, fin: 11, phase: 'morning', isNight: false, heureLit: 8, nom: 'Matin' },
  { id: '11h_16h', debut: 11, fin: 16, phase: 'day', isNight: false, heureLit: 13, nom: 'Journée' },
  { id: '16h_18h', debut: 16, fin: 18, phase: 'evening', isNight: false, heureLit: 17, nom: "Fin d'après-midi" },
  { id: '18h_7h', debut: 18, fin: 7, phase: 'night', isNight: true, heureLit: 22, nom: 'Nuit' },
];

export function dansCreneau(heure, { debut, fin }) {
  return debut < fin ? heure >= debut && heure < fin : heure >= debut || heure < fin;
}

// heure = nombre de 0 à 23 (les minutes ne changent rien : 10 h 59 est encore le matin)
export function creneauPour(heure, creneaux = CRENEAUX) {
  const h = ((Math.floor(heure) % 24) + 24) % 24;
  return creneaux.find((c) => dansCreneau(h, c)) || creneaux[0];
}

// ---------- Images ----------
// Nom de fichier → { theme, creneau, variante }. Ex. « chambre-noel-18h_7h_1.png ».
// Renvoie null pour ce qui n'est pas une chambre (ex. la planche décoration-noel).
const MOTIF = /^chambre-(?:([a-z]+)-)?(\d{1,2}h_\d{1,2}h)(?:_(\d))?\.(?:png|jpe?g|webp)$/;
export function lireNomImage(nom) {
  const m = MOTIF.exec(nom);
  if (!m) return null;
  return { theme: m[1] || THEME_DEFAUT, creneau: m[2], variante: m[3] ? Number(m[3]) : null };
}

// { 'chemin/chambre-noel-7h_11h.png': url, … } → { 'noel/7h_11h': url, … }
// Pour la nuit, la variante _1 (sans étincelles figées) gagne : Phaser anime les étincelles.
export function indexerImages(fichiers) {
  const index = {};
  const variantes = {};
  for (const [chemin, url] of Object.entries(fichiers)) {
    const info = lireNomImage(chemin.split('/').pop());
    if (!info) continue;
    const cle = `${info.theme}/${info.creneau}`;
    const rang = info.variante === null || info.variante === 1 ? 0 : info.variante; // _1 ou rien = meilleur
    if (!(cle in index) || rang < variantes[cle]) {
      index[cle] = url;
      variantes[cle] = rang;
    }
  }
  return index;
}

// Image à afficher pour (créneau, thème) : celle du thème, sinon celle du thème « default »
// au même créneau, sinon null = la chambre dessinée d'origine (tuiles + meubles).
export function resoudreImage(creneauId, theme, index) {
  for (const t of [theme, THEME_DEFAUT]) {
    if (index[`${t}/${creneauId}`]) return { cle: `${t}/${creneauId}`, url: index[`${t}/${creneauId}`], theme: t };
  }
  return null;
}

// ---------- Paramètres de debug (?hour=22&theme=noel) ----------
export function lireDebug(recherche) {
  const p = new URLSearchParams(recherche);
  const debug = {};
  const h = p.get('hour');
  if (h !== null && h !== '' && Number.isFinite(Number(h))) debug.heure = Number(h);
  const t = p.get('theme');
  if (t && /^[a-z]+$/.test(t)) debug.theme = t;
  return debug;
}

// ---------- Le « store » partagé (chambre Phaser + OS) ----------
// maintenant : fonction qui donne la date (injectée pour les tests)
// debug : { heure?, theme? } qui remplacent l'horloge et la saison
export function creerAmbiance({ maintenant = () => new Date(), debug = {}, images = {} } = {}) {
  let heureLit = null; // heure choisie avec le lit (null = heure réelle)
  let abonnes = [];
  let etat = calculer();

  function calculer() {
    const date = maintenant();
    const heureReelle = date.getHours();
    const heure = heureLit ?? debug.heure ?? heureReelle;
    const creneau = creneauPour(heure);
    const theme = debug.theme ?? themePour(date);
    return {
      heure,
      theme,
      creneau: creneau.id,
      phase: creneau.phase,
      isNight: creneau.isNight,
      image: resoudreImage(creneau.id, theme, images), // null = chambre d'origine
      forceParLit: heureLit !== null,
    };
  }

  // Recalcule ; ne prévient les abonnés que si quelque chose a changé
  function verifier(raison = 'horloge') {
    const avant = etat;
    etat = calculer();
    if (avant.creneau !== etat.creneau || avant.theme !== etat.theme || avant.image?.cle !== etat.image?.cle) {
      abonnes.forEach((fn) => fn(etat, avant, raison));
    }
    return etat;
  }

  return {
    etat: () => etat,
    // fn(etat, avant, raison) ; renvoie la fonction pour se désabonner
    surChangement(fn) {
      abonnes.push(fn);
      return () => { abonnes = abonnes.filter((a) => a !== fn); };
    },
    // Le lit : dormir jusqu'à une heure (0-23), ou null = revenir à l'heure réelle
    reposerJusqua(heure) {
      heureLit = heure;
      return verifier('lit');
    },
    // À appeler régulièrement (la chambre le fait toutes les 30 s) : le créneau change à l'heure pile
    verifier,
  };
}

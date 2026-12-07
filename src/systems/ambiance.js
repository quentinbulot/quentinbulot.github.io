// L'ambiance du moment, partagée par la chambre (Phaser) et l'OS : UNE seule source de vérité.
// Règles (saisons, créneaux, images) : ambiance-regles.js.
import { creerAmbiance, indexerImages, lireDebug } from './ambiance-regles.js';

// Toutes les images de src/assets/ambiances/ (chambre-[theme-]Xh_Yh[_1].png), trouvées au build :
// déposer une nouvelle image suffit, rien à déclarer. Vite renvoie leur URL finale.
const fichiers = import.meta.glob('../assets/ambiances/chambre-*.png', { eager: true, query: '?url', import: 'default' });
export const IMAGES = indexerImages(fichiers);

// En dev seulement : ?hour=22&theme=noel, ?hour=17&theme=default, ?theme=default…
const debug = import.meta.env.DEV ? lireDebug(window.location.search) : {};

export const ambiance = creerAmbiance({ debug, images: IMAGES });

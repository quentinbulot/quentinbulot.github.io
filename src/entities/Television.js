// La télé posée sur la commode blanche : elle joue l'opening de JoJo partie 2 DANS son écran.
// - Vidéo = objet Phaser (au bon depth, pixels nets), calée sur l'écran : x 106 → 158, y 20 → 44.
// - La nuit (isNight), l'écran allumé éclaire la commode et le parquet devant : halo en paliers
//   (4 niveaux d'opacité, aucun flou), mélange ADD, teinte prise sur l'image de la vidéo.
// - Pendant qu'elle joue, la musique de la chambre s'efface (sons.js) ; le son de la vidéo suit
//   le bouton haut-parleur du site (coupé = vidéo muette).
import Phaser from 'phaser';
import { VIDEO_TELE } from '../systems/medias.js';
import { musiqueTele, sonActif, surChangementSon } from '../systems/sons.js';

const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const OPACITES = [0.34, 0.22, 0.13, 0.06]; // paliers du halo, du plus proche au plus loin
const TEINTE_FROIDE = [150, 175, 255];   // lumière « écran » de base, mêlée à la couleur de l'image
// Volume de la vidéo (0 à 1). 0.56 → 0.2 le 7 déc : doux, au niveau de la musique cocooning
// de la chambre. Régler ici.
const VOLUME_VIDEO = 0.2;

export default class Television {
  // ecran = { x, y, l, h } (pixels du jeu) ; profondeur = juste au-dessus de la commode
  constructor(scene, { ecran, profondeur }) {
    this.scene = scene;
    this.ecran = ecran;
    this.profondeur = profondeur;
    this.allumee = false;
    this.nuit = false;
    this.video = null; // créée au 1er allumage (la vidéo n'est pas téléchargée avant)

    // Petit flash « tube cathodique » à l'allumage / l'extinction
    this.flash = scene.add.rectangle(ecran.x, ecran.y + ecran.h / 2, ecran.l, 1, 0xf5f7fa)
      .setOrigin(0, 0.5).setDepth(profondeur + 0.02).setVisible(false);

    this.lumiere = scene.add.image(0, 0, this.texturLumiere()).setOrigin(0, 0)
      .setDepth(900).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.echantillon = document.createElement('canvas'); // 1×1 : couleur moyenne de l'image
    this.echantillon.width = this.echantillon.height = 1;
    this.ctxEchantillon = this.echantillon.getContext('2d', { willReadFrequently: true });

    this.desabonnerSon = surChangementSon((actif) => this.video?.setMute(!actif));
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.detruire());
  }

  // Texture blanche du halo (créée une fois) : 4 paliers selon la distance à l'écran.
  // Forme : lueur autour de l'écran + cône qui s'élargit sur la commode puis le parquet.
  texturLumiere() {
    const cle = 'lumiere-tele';
    if (this.scene.textures.exists(cle)) return cle;
    const { x, y, l, h } = this.ecran;
    const W = this.scene.scale.width;
    const H = this.scene.scale.height;
    const tex = this.scene.textures.createCanvas(cle, W, H);
    const ctx = tex.getContext();
    const bas = y + h;   // bas de l'écran
    const cx = x + l / 2;
    for (let py = y - 6; py < Math.min(H, bas + 70); py++) {
      for (let px = x - 30; px < x + l + 30; px++) {
        let d; // « distance » en pixels, arrondie au palier
        if (py < bas) {
          // autour de l'écran : simple cadre lumineux
          const dx = Math.max(x - px, px - (x + l - 1), 0);
          const dy = Math.max(y - py, 0);
          d = Math.max(dx, dy) * 3;
        } else {
          // devant : cône qui s'ouvre de 1 px de chaque côté tous les 2 px vers le bas
          const descente = py - bas;
          const demi = l / 2 + descente / 2;
          const ecart = Math.abs(px + 0.5 - cx) - demi;
          d = descente * 0.9 + Math.max(0, ecart) * 4;
        }
        const palier = Math.floor(d / 16);
        if (palier >= OPACITES.length) continue;
        ctx.fillStyle = `rgba(255,255,255,${OPACITES[palier]})`;
        ctx.fillRect(px, py, 1, 1);
      }
    }
    // l'écran lui-même n'est pas « éclairé » (la vidéo est déjà lumineuse)
    ctx.clearRect(x, y, l, h);
    tex.refresh();
    return cle;
  }

  basculer() {
    if (this.allumee) this.eteindre();
    else this.allumer();
  }

  allumer() {
    if (this.allumee) return;
    this.allumee = true;
    const { x, y, l, h } = this.ecran;
    if (!this.video) {
      this.video = this.scene.add.video(x, y).setOrigin(0, 0).setDepth(this.profondeur);
      this.video.loadURL(VIDEO_TELE);
      // Fin de l'opening : la télé s'éteint toute seule
      this.video.on(Phaser.GameObjects.Events.VIDEO_COMPLETE, () => this.eteindre());
      // La taille réelle n'est connue qu'au chargement : on recale alors sur l'écran
      this.video.on(Phaser.GameObjects.Events.VIDEO_CREATED, () => this.video.setDisplaySize(l, h));
    }
    this.video.setDisplaySize(l, h).setVisible(true);
    this.video.setMute(!sonActif());
    this.video.setVolume(VOLUME_VIDEO);
    this.video.play(false); // un appui de touche vient d'avoir lieu : le son est autorisé
    musiqueTele(true);
    this.animerFlash(true);
    this.majLumiere();
    // Couleur de la lumière : un coup d'œil à l'image 6 fois par seconde (pas à chaque image)
    this.minuteur = this.scene.time.addEvent({ delay: 160, loop: true, callback: () => this.vivre() });
  }

  eteindre() {
    if (!this.allumee) return;
    this.allumee = false;
    this.minuteur?.remove();
    this.minuteur = null;
    if (this.video) {
      this.video.stop();        // pause…
      this.video.seekTo(0);     // …et retour au début : le prochain allumage reprend l'opening
      // PIÈGE Phaser 4.2 : quand la page redevient visible (onglet refermé, retour sur la fenêtre),
      // Video.globalResume relance la lecture même après stop(), sauf si la vidéo est marquée
      // « en pause par le code ». Sans ça, l'opening repartait tout seul, invisible, avec le son.
      // (play() au prochain allumage enlève cette marque.)
      this.video.setPaused(true);
      this.video.setVisible(false);
    }
    musiqueTele(false);
    this.lumiere.setVisible(false);
    this.animerFlash(false);
  }

  // Ligne blanche qui s'ouvre (allumage) ou se referme (extinction), en 3 paliers
  animerFlash(allumage) {
    if (SANS_ANIM) return;
    const { l, h } = this.ecran;
    const hauteurs = allumage ? [2, h / 2, h] : [h / 2, 2, 1];
    this.flash.setVisible(true).setAlpha(allumage ? 0.9 : 0.8);
    hauteurs.forEach((valeur, i) => this.scene.time.delayedCall(i * 45, () => this.flash.setSize(l, Math.round(valeur))));
    this.scene.time.delayedCall(hauteurs.length * 45, () => this.flash.setVisible(false));
  }

  // Appelé par la chambre à chaque changement d'ambiance
  regler(isNight) {
    this.nuit = isNight;
    this.majLumiere();
  }

  majLumiere() {
    this.lumiere.setVisible(this.allumee && this.nuit); // éteinte aussitôt le jour venu ou la télé coupée
  }

  // Lumière « vivante » : teinte de l'image en cours + légère variation d'intensité (en paliers)
  vivre() {
    if (!this.allumee || !this.nuit) return;
    let [r, g, b] = TEINTE_FROIDE;
    const el = this.video?.video;
    if (el && el.readyState >= 2) {
      try {
        this.ctxEchantillon.drawImage(el, 0, 0, 1, 1);
        const [vr, vg, vb] = this.ctxEchantillon.getImageData(0, 0, 1, 1).data;
        const m = Math.max(vr, vg, vb, 1);
        // moitié couleur de l'image (ravivée), moitié lumière froide d'écran
        r = (r + (vr / m) * 255) / 2;
        g = (g + (vg / m) * 255) / 2;
        b = (b + (vb / m) * 255) / 2;
      } catch {
        // image pas encore lisible : on garde la lumière froide
      }
    }
    this.lumiere.setTint(Phaser.Display.Color.GetColor(Math.round(r), Math.round(g), Math.round(b)));
    const paliers = [0.8, 0.9, 1];
    this.lumiere.setAlpha(SANS_ANIM ? 0.9 : paliers[Math.floor(Math.random() * paliers.length)]);
  }

  detruire() {
    this.desabonnerSon();
    if (this.allumee) musiqueTele(false);
    this.allumee = false;
  }
}

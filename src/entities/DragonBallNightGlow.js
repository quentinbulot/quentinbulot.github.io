// La boule de cristal à 4 étoiles (meuble blanc en bas à droite) devient une petite lampe la nuit.
// Allumée dès que isNight === true, quel que soit le thème (default, noel…).
// 100 % pixel art : disques dessinés ligne par ligne (pas de cercle lissé), tailles entières,
// mélange ADD (la lumière s'ajoute aux couleurs). Aucun corps physique, aucune zone cliquable.
import Phaser from 'phaser';

const COULEURS = { coeur: 0xffe066, milieu: 0xff9f1c, exterieur: 0xd96b14, etincelle: 0xffe875 };
// Anneaux du plus grand au plus petit : [rayon en pixels, couleur, opacité de base].
// Les images de nuit ont déjà une lueur peinte : on reste léger pour ne pas « brûler » le centre.
const ANNEAUX = [
  [17, COULEURS.exterieur, 0.07],
  [13, COULEURS.exterieur, 0.09],
  [9, COULEURS.milieu, 0.12],
  [5, COULEURS.coeur, 0.18],
];
const PERIODE = 3100;           // ms, une respiration complète (entre 2,8 et 3,5 s)
const ALPHA_MIN = 0.75;          // l'opacité oscille entre 0.75 et 1
const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Disque « pixel » : pour chaque ligne, un rectangle de 1 px de haut (bords en escalier nets)
function disque(g, cx, cy, r, couleur, alpha) {
  g.fillStyle(couleur, alpha);
  for (let dy = -r; dy <= r; dy++) {
    const demi = Math.floor(Math.sqrt(r * r - dy * dy));
    g.fillRect(cx - demi, cy + dy, demi * 2 + 1, 1);
  }
}

export default class DragonBallNightGlow {
  // x, y = centre de la boule (pixels du jeu) ; profondeur = juste au-dessus du meuble
  constructor(scene, { x, y, profondeur }) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.profondeur = profondeur;
    this.actif = false;
    this.ecart = null; // rayon en plus/en moins (-1, 0, 1) : redessiné seulement s'il change

    this.halo = scene.add.graphics().setDepth(profondeur).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    this.coeur = scene.add.graphics().setDepth(profondeur + 0.01).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    disque(this.coeur, x, y, 2, COULEURS.coeur, 1);
    this.coeur.setAlpha(0.25);
    this.etincelles = [];
    this.minuteurs = [];

    this.surUpdate = this.respirer.bind(this);
    // La scène s'arrête ou est détruite : on range tout
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.detruire());
  }

  // allume / éteint selon l'ambiance
  regler(isNight) {
    if (isNight) this.allumer();
    else this.eteindre();
  }

  allumer() {
    if (this.actif) return;
    this.actif = true;
    this.halo.setVisible(true);
    this.coeur.setVisible(true);
    this.ecart = null;
    this.respirer(this.scene.time.now);
    if (SANS_ANIM) return; // lumière fixe, sans pulsation ni étincelles
    this.scene.events.on(Phaser.Scenes.Events.UPDATE, this.surUpdate);
    this.programmerScintillement();
    this.programmerEtincelles();
  }

  eteindre() {
    if (!this.actif) return;
    this.actif = false;
    this.scene.events.off(Phaser.Scenes.Events.UPDATE, this.surUpdate);
    this.minuteurs.forEach((m) => m.remove(false));
    this.minuteurs = [];
    this.etincelles.forEach((e) => { this.scene.tweens.killTweensOf(e); e.destroy(); });
    this.etincelles = [];
    this.halo.setVisible(false);
    this.coeur.setVisible(false);
  }

  // Respiration : sinus lent sur l'opacité, et rayon qui grandit/rétrécit d'1 px par paliers
  respirer(temps) {
    const s = SANS_ANIM ? 1 : Math.sin((temps / PERIODE) * Math.PI * 2);
    this.halo.setAlpha(ALPHA_MIN + (1 - ALPHA_MIN) * (s + 1) / 2);
    const ecart = Math.round(s); // -1, 0 ou 1 : paliers discrets
    if (ecart === this.ecart) return;
    this.ecart = ecart;
    this.halo.clear();
    // L'anneau extérieur bouge de ±1 px (×2 en pointe), les autres restent stables
    ANNEAUX.forEach(([r, couleur, alpha], i) => {
      disque(this.halo, this.x, this.y, r + (i === 0 ? ecart * 2 : i === 1 ? ecart : 0), couleur, alpha);
    });
  }

  // Micro-scintillement irrégulier du cœur doré
  programmerScintillement() {
    const m = this.scene.time.delayedCall(Phaser.Math.Between(60, 220), () => {
      if (!this.actif) return;
      this.coeur.setAlpha(Phaser.Math.FloatBetween(0.1, 0.35));
      this.programmerScintillement();
    });
    this.garder(m);
  }

  // De temps en temps, 1 ou 2 étincelles montent au-dessus de la boule
  programmerEtincelles() {
    const m = this.scene.time.delayedCall(Phaser.Math.Between(900, 2200), () => {
      if (!this.actif) return;
      const n = Phaser.Math.Between(1, 2);
      for (let i = 0; i < n; i++) this.etincelle(i * 180);
      this.programmerEtincelles();
    });
    this.garder(m);
  }

  etincelle(retard) {
    const g = this.scene.add.graphics().setDepth(this.profondeur + 0.02).setBlendMode(Phaser.BlendModes.ADD);
    g.fillStyle(COULEURS.etincelle, 1);
    if (Math.random() < 0.6) g.fillRect(0, 0, 1, 1); // 1 pixel
    else { g.fillRect(-1, 0, 3, 1); g.fillRect(0, -1, 1, 3); } // petite croix 3×3
    g.setPosition(this.x + Phaser.Math.Between(-3, 3), this.y - 3);
    g.setAlpha(0);
    this.etincelles.push(g);
    const monte = Phaser.Math.Between(4, 8);
    this.scene.tweens.chain({
      targets: g,
      delay: retard,
      tweens: [
        { alpha: 1, duration: 1 },
        // ease Stepped : la montée se fait pixel par pixel, sans glisser entre deux pixels
        { y: g.y - monte, duration: monte * 140, ease: 'Stepped', easeParams: [monte] },
        { alpha: 0.5, duration: 1, delay: 120 }, // extinction en 2 paliers
        { alpha: 0, duration: 1, delay: 160 },
      ],
      onComplete: () => {
        this.etincelles = this.etincelles.filter((e) => e !== g);
        g.destroy();
      },
    });
  }

  garder(minuteur) {
    this.minuteurs = this.minuteurs.filter((m) => m.getProgress() < 1);
    this.minuteurs.push(minuteur);
  }

  detruire() {
    this.eteindre();
    this.halo.destroy();
    this.coeur.destroy();
  }
}

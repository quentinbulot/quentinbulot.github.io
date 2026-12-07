// Émote « JoJo-dachi » : la pose, déclenchée en tapant J → O → J → O dans la chambre.
// - Pose de Giorno : planche 4 images de la tenue active (tenues/pose-<id>.png, une par tenue)
//   (texture « pose-tenue » préparée par la chambre, voir creerTexturesTenue).
// - Images 0 → 1 → 2 → 3, puis la pose finale tenue ~2,8 s.
// - Des « ゴゴゴ » pixel (Menacing) flottent autour, aura violette et dorée en paliers (ADD, zéro flou).
// - Le perso physique est caché et IMMOBILE pendant la pose : un sprite à part joue l'émote,
//   la boîte de collision ne bouge donc jamais (pas de décalage possible).
import Phaser from 'phaser';

const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const MAINTIEN = 2800;   // ms sur la pose finale
const RECHARGE = 1500;   // ms d'attente avant de pouvoir refaire la pose (anti-spam)
const DELAI_TOUCHE = 1800; // ms max entre deux touches de la séquence
const SEQUENCE = ['j', 'o', 'j', 'o'];

// ゴ en pixels (10×8) : « コ » + dakuten. # = trait, le contour sombre est ajouté autour.
const GO = [
  '......#.#.',
  '.......#.#',
  '######....',
  '.....#....',
  '.....#....',
  '.....#....',
  '.....#....',
  '######....',
];
const COULEUR_GO = '#c86bd6';
const CONTOUR = '#1a1826';

// Anneaux de l'aura : [demi-largeur, demi-hauteur, couleur, opacité], du plus grand au plus petit
const AURA = [
  [13, 17, 0x7a48a8, 0.22],
  [10, 14, 0xb55088, 0.22],
  [7, 11, 0xfeae34, 0.2],
];

function textureGo(scene) {
  const cle = 'menacing-go';
  if (scene.textures.exists(cle)) return cle;
  const L = GO[0].length + 2;
  const H = GO.length + 2;
  const tex = scene.textures.createCanvas(cle, L, H);
  const ctx = tex.getContext();
  const plein = (x, y) => GO[y]?.[x] === '#';
  for (let y = -1; y <= GO.length; y++) {
    for (let x = -1; x <= GO[0].length; x++) {
      if (plein(x, y)) ctx.fillStyle = COULEUR_GO;
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => plein(x + dx, y + dy))) ctx.fillStyle = CONTOUR;
      else continue;
      ctx.fillRect(x + 1, y + 1, 1, 1);
    }
  }
  tex.refresh();
  return cle;
}

// Ellipse « pixel » : un rectangle de 1 px de haut par ligne (bords en escalier nets)
function ellipse(g, cx, cy, rx, ry, couleur, alpha) {
  g.fillStyle(couleur, alpha);
  for (let dy = -ry; dy <= ry; dy++) {
    const demi = Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
    g.fillRect(cx - demi, cy + dy, demi * 2 + 1, 1);
  }
}

export default class EmoteJojo {
  // perso = le sprite du joueur ; peutEcouter() = true si la séquence est autorisée maintenant
  constructor(scene, perso, peutEcouter) {
    this.scene = scene;
    this.perso = perso;
    this.peutEcouter = peutEcouter;
    this.active = false;
    this.rechargeJusqua = 0;
    this.saisie = [];
    this.derniereTouche = 0;

    scene.anims.create({
      key: 'jojo-dachi',
      frames: [
        // Rapide (~0,15 s) : le perso claque la pose d'un coup, façon Giorno
        { key: 'pose-tenue', frame: 0, duration: 40 },
        { key: 'pose-tenue', frame: 1, duration: 50 },
        { key: 'pose-tenue', frame: 2, duration: 60 },
        { key: 'pose-tenue', frame: 3, duration: 100 },
      ],
      repeat: 0,
    });
    this.sprite = scene.add.sprite(0, 0, 'pose-tenue', 0).setOrigin(0.5, 1).setVisible(false);
    this.aura = scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
    const cle = textureGo(scene);
    this.gos = [0, 1, 2].map(() => scene.add.image(0, 0, cle).setOrigin(0.5, 0.5).setVisible(false).setDepth(998));

    this.surTouche = this.surTouche.bind(this);
    window.addEventListener('keydown', this.surTouche);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => window.removeEventListener('keydown', this.surTouche));
  }

  // Écoute J O J O : pas dans un champ de texte, pas quand l'OS / un dialogue / un menu est ouvert
  surTouche(e) {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    const cible = e.target;
    if (cible && (cible.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(cible.tagName))) return;
    if (!this.peutEcouter() || this.active) { this.saisie = []; return; }
    const k = e.key.toLowerCase();
    const maintenant = performance.now();
    if (maintenant - this.derniereTouche > DELAI_TOUCHE) this.saisie = [];
    this.derniereTouche = maintenant;
    this.saisie.push(k);
    // on ne garde que la fin qui colle au début de la séquence (« jjojo » marche aussi)
    while (this.saisie.length && !SEQUENCE.slice(0, this.saisie.length).every((t, i) => t === this.saisie[i])) {
      this.saisie.shift();
    }
    if (this.saisie.length === SEQUENCE.length) {
      this.saisie = [];
      if (maintenant >= this.rechargeJusqua) this.jouer();
    }
  }

  jouer() {
    const { x, y } = this.perso;
    this.active = true;
    this.perso.body.stop();
    this.perso.anims.stop();
    this.perso.setVisible(false);
    this.sprite.setPosition(Math.round(x), Math.round(y)).setDepth(this.perso.depth).setTint(this.perso.tintTopLeft)
      .setVisible(true).play('jojo-dachi');
    // Aura : 3 anneaux qui « respirent » d'un cran (± 1 px), en paliers
    this.aura.setDepth(this.perso.depth - 0.1).setVisible(true);
    let pas = 0;
    const dessinerAura = () => {
      this.aura.clear();
      const ecart = SANS_ANIM ? 0 : [0, 1, 0, -1][pas++ % 4];
      for (const [rx, ry, c, a] of AURA) ellipse(this.aura, Math.round(x), Math.round(y) - 13, rx + ecart, ry + ecart, c, a);
    };
    dessinerAura();
    this.minuteurAura = this.scene.time.addEvent({ delay: 140, loop: true, callback: dessinerAura });

    // ゴゴゴ : à gauche, à droite et au-dessus, montent doucement par pas de 1 px
    const places = [[-16, -18], [16, -24], [0, -40]]; // au-dessus de la tête (cadre 32 px de haut)
    this.gos.forEach((go, i) => {
      const [dx, dy] = places[i];
      go.setPosition(Math.round(x + dx), Math.round(y + dy)).setAlpha(0).setVisible(true);
      this.scene.time.delayedCall(250 + i * 220, () => {
        if (!this.active) return;
        go.setAlpha(1);
        if (SANS_ANIM) return;
        this.scene.tweens.add({
          targets: go, y: go.y - 6, duration: 2400, ease: 'Linear',
          onUpdate: () => { go.y = Math.round(go.y); }, // reste sur la grille de pixels
        });
        // léger clignotement en 2 paliers (pas de fondu lissé)
        this.scene.tweens.add({ targets: go, alpha: 0.6, duration: 300, yoyo: true, repeat: -1, ease: 'Stepped' });
      });
    });

    this.fin = this.scene.time.delayedCall(480 + MAINTIEN, () => this.arreter());
  }

  // Fin normale, ou annulée par une touche de déplacement : le contrôle revient tout de suite
  arreter() {
    if (!this.active) return;
    this.active = false;
    this.rechargeJusqua = performance.now() + RECHARGE;
    this.fin?.remove();
    this.minuteurAura?.remove();
    this.sprite.stop().setVisible(false);
    this.aura.clear().setVisible(false);
    for (const go of this.gos) {
      this.scene.tweens.killTweensOf(go);
      go.setVisible(false);
    }
    this.perso.setVisible(true);
  }
}

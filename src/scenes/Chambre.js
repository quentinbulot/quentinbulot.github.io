import Phaser from 'phaser';
import { creerIndice, afficherIndice, cacherIndice, touche } from '../ui/indices.js';
import { ouvrirOS } from '../os/os.js';
import { dire } from '../ui/dialogue.js';
import { montrerAccueil } from '../ui/accueil.js';
import { croix, estTactile } from '../ui/manette.js';
import dialogues from '../../content/dialogues.json'; // les répliques, hors du code

// Numéros des tuiles dans tileset-chambre.png (128×16 : une rangée de cases 16×16)
const TUILE = {
  PARQUET_A: 0,
  PARQUET_B: 1,
  MUR_HAUT: 2,   // poutre en bois
  MUR_MILIEU: 3, // bleu marine
  MUR_BAS: 4,    // liseré blanc + turquoise
};

// Meubles : [nom du fichier, x, y, pieds] en pixels (coin haut-gauche), comme l'aperçu v4.
// pieds = [dx, dy, largeur, hauteur] : boîte de collision au SOL, relative au meuble.
// Vue 3/4 → on ne bloque que le bas du meuble (sa trace au sol), pas le haut dessiné.
// Pas de pieds = on peut marcher dessus (tapis, paillasson) ou c'est dans le mur.
// L'ordre compte : chaque image est dessinée par-dessus les précédentes.
const MEUBLES = [
  ['cadre_uk', 138, 6],
  ['commode_tv', 100, 18, [0, 30, 64, 22]],
  ['porte', 182, 4],
  ['paillasson', 184, 48],
  ['bureau', 14, 22, [0, 24, 64, 24]],
  ['tour', 82, 44, [0, 12, 12, 10]],
  ['tapis', 60, 124],
  ['radiateur', 8, 136, [0, 0, 8, 28]],
  ['lit', 22, 112, [0, 2, 46, 54]],
  ['chevet', 70, 152, [0, 4, 14, 12]],
  ['etagere_basse', 150, 148, [0, 6, 28, 14]],
  ['etagere', 200, 58, [0, 6, 16, 36]],
  ['meuble_chaussures', 200, 100, [0, 4, 16, 20]],
  ['dressing', 192, 124, [0, 4, 24, 40]],
  ['chaise', 34, 52, [3, 20, 14, 7]],
];
const DOSSIER = 'assets/sprites/chambre/';

// Perso : planche 48×96 = 4 lignes (directions) × 3 colonnes (immobile, pas A, pas B)
// Numéro d'image = ligne × 3 + colonne
const DIRECTIONS = { bas: 0, haut: 1, gauche: 2, droite: 3 };
const VITESSE = 60; // pixels par seconde

// Objets avec lesquels on peut interagir.
// zone = où doivent se trouver les PIEDS du perso [x, y, largeur, hauteur]
// regard = direction dans laquelle il doit regarder
const INTERACTIONS = [
  { nom: 'pc', zone: [14, 70, 64, 18], regard: 'haut', texte: 'Utiliser le PC' },
];
const DELAI_AIDE = 6000;

// S'asseoir au bureau : chaise = image 20×28 en (34, 52), dossier de y 52 à 71.
// Assis, ses pieds sont en y 66 : seule la tête dépasse du dossier.
const CHAISE = { x: 44, devant: 88, assis: 66, profondeur: 71 }; // profondeur < chaise (72)
const ECRANS = { x: 46, y: 36, zoom: 4 }; // centre des 2 écrans, zoom de la caméra
// Accessibilité : si la personne a réduit les animations dans son système
const SANS_ANIM = window.matchMedia('(prefers-reduced-motion: reduce)').matches; // ms sans bouger avant d'afficher l'aide

const LARGEUR = 14; // en tuiles
const HAUTEUR = 11;

// Construit la grille : 3 rangées de mur en haut, puis du parquet.
function grilleChambre() {
  const grille = [];
  for (let y = 0; y < HAUTEUR; y++) {
    const ligne = [];
    for (let x = 0; x < LARGEUR; x++) {
      if (y === 0) ligne.push(TUILE.MUR_HAUT);
      else if (y === 1) ligne.push(TUILE.MUR_MILIEU);
      else if (y === 2) ligne.push(TUILE.MUR_BAS);
      // Même alternance que l'aperçu : la lame B revient une case sur trois
      else ligne.push((x + y) % 3 ? TUILE.PARQUET_A : TUILE.PARQUET_B);
    }
    grille.push(ligne);
  }
  return grille;
}

export default class Chambre extends Phaser.Scene {
  constructor() {
    super('Chambre');
  }

  // preload() : charge les images AVANT create(). Chemin relatif à public/
  preload() {
    this.load.image('tuiles-chambre', 'assets/tilesets/tileset-chambre.png');
    this.load.image('decor_sous', DOSSIER + 'decor_sous.png');
    this.load.image('decor_cadre', DOSSIER + 'decor_cadre.png');
    for (const [nom] of MEUBLES) {
      this.load.image(nom, DOSSIER + nom + '.png'); // la clé = le nom du fichier
    }
    this.load.spritesheet('perso', 'assets/sprites/perso/perso.png', {
      frameWidth: 16,
      frameHeight: 24,
    });
    // La bulle « ! » contient 2 images de 12×14 côte à côte → spritesheet
    this.load.spritesheet('bulle', DOSSIER + 'bulle_exclamation.png', {
      frameWidth: 12,
      frameHeight: 14,
    });
  }

  create() {
    // Une tilemap créée depuis un tableau JS (plus tard : depuis Tiled)
    const carte = this.make.tilemap({
      data: grilleChambre(),
      tileWidth: 16,
      tileHeight: 16,
    });
    const tuiles = carte.addTilesetImage('tuiles-chambre'); // relie l'image à la carte
    carte.createLayer(0, tuiles, 0, 0); // calque 0, placé en haut à gauche

    // setOrigin(0, 0) : on place l'image par son coin haut-gauche (par défaut : son centre)
    this.add.image(0, 0, 'decor_sous').setOrigin(0, 0); // poutre, soleil, ombres

    // Groupe « statique » : des boîtes qui ne bougent jamais (les meubles)
    this.obstacles = this.physics.add.staticGroup();
    for (const [nom, x, y, pieds] of MEUBLES) {
      const image = this.add.image(x, y, nom).setOrigin(0, 0);
      if (pieds) {
        // Profondeur = haut de la trace au sol. Le perso (profondeur = ses pieds)
        // passe devant si ses pieds sont plus bas, derrière sinon.
        // Sans pieds (tapis, porte…) : profondeur 0, toujours derrière lui.
        image.setDepth(y + pieds[1]);
        const [dx, dy, l, h] = pieds;
        // Zone = rectangle invisible ; on lui donne un corps physique statique
        const zone = this.add.zone(x + dx, y + dy, l, h).setOrigin(0, 0);
        this.obstacles.add(zone);
      }
    }

    // Bulle « ! » au-dessus du PC : alterne ses 2 images
    this.anims.create({
      key: 'bulle-rebond',
      frames: this.anims.generateFrameNumbers('bulle', { start: 0, end: 1 }),
      frameRate: 2, // 2 images par seconde
      repeat: -1,   // en boucle
    });
    this.add.sprite(36, 6, 'bulle').setOrigin(0, 0).play('bulle-rebond').setDepth(999);

    this.creerPerso();

    this.add.image(0, 0, 'decor_cadre').setOrigin(0, 0).setDepth(1000); // bordures + lucarne, par-dessus tout

    // Indices HTML : « E / Espace » près du perso, et l'aide si on ne bouge pas
    this.indiceAction = creerIndice('indice-action');
    this.indiceAide = creerIndice('indice-aide');
    this.indiceAide.setAttribute('role', 'status'); // lu par les lecteurs d'écran
    this.dernierMouvement = this.time.now; // horloge de Phaser, en ms
    this.bloque = true; // true pendant l'accueil, un dialogue ou quand l'OS est ouvert

    // Bouton A de la manette tactile = E / Espace. Ignoré quand le perso est bloqué
    // (sinon l'appui qui ferme un dialogue relancerait aussitôt l'interaction)
    this.appuiA = false;
    document.addEventListener('bouton-a', () => { if (!this.bloque) this.appuiA = true; });

    // Calque d'accueil : « Commencer » lance la 1re réplique, « Ouvrir le PC » saute direct à l'OS
    montrerAccueil(this, {
      commencer: () => this.time.delayedCall(300, () => this.parler('arrivee')),
      ouvrirPC: () => this.raccourciPC(),
    });
  }

  // Affiche une réplique de content/dialogues.json ; le perso est figé pendant ce temps
  parler(cle, ensuite) {
    this.bloque = true;
    this.perso.body.stop();
    this.perso.anims.stop();
    this.perso.setFrame(DIRECTIONS[this.direction] * 3);
    cacherIndice(this.indiceAction);
    cacherIndice(this.indiceAide);
    dire(this, dialogues[cle], () => {
      this.oublierTouches();
      if (ensuite) return ensuite();
      this.dernierMouvement = this.time.now;
      this.bloque = false;
    });
  }

  // Les touches appuyées pendant un dialogue ou dans l'OS ne doivent pas
  // déclencher une interaction en revenant dans le jeu
  oublierTouches() {
    this.touches.E.reset();
    this.touches.SPACE.reset();
    this.appuiA = false;
  }

  creerPerso() {
    // Une animation de marche par direction : pas A, immobile, pas B, immobile…
    for (const [nom, ligne] of Object.entries(DIRECTIONS)) {
      const i = ligne * 3;
      this.anims.create({
        key: 'marche-' + nom,
        frames: this.anims.generateFrameNumbers('perso', { frames: [i + 1, i, i + 2, i] }),
        frameRate: 8,
        repeat: -1,
      });
    }

    // Sprite avec physique. Origine (0.5, 1) = le point de référence est sous ses pieds
    this.perso = this.physics.add.sprite(86, 116, 'perso', 0).setOrigin(0.5, 1);
    // Boîte de collision = seulement les pieds (10×5 px), pas la tête
    this.perso.body.setSize(10, 5).setOffset(3, 19);

    // Zone où les pieds peuvent aller : le parquet (sous les 3 rangées de mur)
    this.physics.world.setBounds(8, 44, 208, 124);
    this.perso.setCollideWorldBounds(true);

    // Le perso est arrêté par les meubles
    this.physics.add.collider(this.perso, this.obstacles);

    this.direction = 'bas';
    // Flèches + ZQSD (clavier AZERTY)
    this.touches = this.input.keyboard.addKeys('UP,DOWN,LEFT,RIGHT,Z,Q,S,D,E,SPACE');
  }

  // update() : appelée à chaque image (~60 fois par seconde)
  update(temps) {
    const t = this.touches;
    if (this.bloque) return; // pendant un dialogue, le perso ne bouge pas

    let vx = 0;
    let vy = 0;
    if (t.LEFT.isDown || t.Q.isDown) vx = -1;
    else if (t.RIGHT.isDown || t.D.isDown) vx = 1;
    if (t.UP.isDown || t.Z.isDown) vy = -1;
    else if (t.DOWN.isDown || t.S.isDown) vy = 1;
    // Manette tactile : la croix prend le relais si aucune touche n'est appuyée
    if (vx === 0) vx = croix.vx;
    if (vy === 0) vy = croix.vy;

    // normalize() : même vitesse en diagonale qu'en ligne droite
    this.perso.body.velocity.set(vx, vy).normalize().scale(VITESSE);
    this.perso.setDepth(this.perso.y); // y = ses pieds (origine en bas)

    this.gererInteraction();

    if (vx === 0 && vy === 0) {
      // À l'arrêt : image « immobile » de la dernière direction
      this.perso.anims.stop();
      this.perso.setFrame(DIRECTIONS[this.direction] * 3);
      // Aide : après DELAI_AIDE ms sans bouger
      if (temps - this.dernierMouvement > DELAI_AIDE) {
        // Que des touches : ZQSD / flèches (E / Espace s'affiche près des objets)
        const fleches = `<span class="touches">${touche('haut')}${touche('bas')}${touche('gauche')}${touche('droite')}</span>`;
        if (estTactile()) {
          // Au doigt : les flèches seules, elles rappellent la croix
          afficherIndice(this.indiceAide, this, fleches, 112, 146, 'Se déplacer : croix en bas à gauche.');
        } else {
          afficherIndice(this.indiceAide, this,
            `<span class="touches">${touche('Z')}${touche('Q')}${touche('S')}${touche('D')}</span> / ` + fleches,
            112, 146, 'Se déplacer : Z Q S D ou flèches.');
        }
      }
      return;
    }
    this.dernierMouvement = temps;
    cacherIndice(this.indiceAide);
    // Direction affichée : le côté gauche/droite l'emporte en diagonale
    if (vx < 0) this.direction = 'gauche';
    else if (vx > 0) this.direction = 'droite';
    else if (vy < 0) this.direction = 'haut';
    else this.direction = 'bas';
    this.perso.anims.play('marche-' + this.direction, true); // true = ne pas redémarrer si déjà en cours
  }

  // Le perso est-il devant un objet interactif, et tourné vers lui ?
  gererInteraction() {
    const { x, y } = this.perso; // y = ses pieds
    const a = this.appuiA; // bouton A touché depuis l'image précédente ?
    this.appuiA = false;
    const cible = INTERACTIONS.find(({ zone, regard }) => {
      const [zx, zy, l, h] = zone;
      return regard === this.direction && x >= zx && x <= zx + l && y >= zy && y <= zy + h;
    });

    if (!cible) {
      cacherIndice(this.indiceAction);
      return;
    }
    // Indice au-dessus de sa tête (24 px de haut + 2 px de marge)
    if (estTactile()) {
      afficherIndice(this.indiceAction, this, touche('A'), x, y - 26, `${cible.texte} : bouton A`);
    } else {
      afficherIndice(this.indiceAction, this,
        `${touche('E')} / ${touche('espace')}`, x, y - 26, `${cible.texte} : E ou Espace`);
    }

    // JustDown = vrai une seule fois par appui (pas en continu si on garde la touche)
    const { E, SPACE } = this.touches;
    if (Phaser.Input.Keyboard.JustDown(E) || Phaser.Input.Keyboard.JustDown(SPACE) || a) {
      this.interagir(cible.nom);
    }
  }

  interagir(nom) {
    if (nom === 'pc') this.parler('pc', () => this.sAsseoir());
  }

  // 1. marche jusque devant la chaise  2. petit saut dessus  3. la caméra plonge vers l'écran
  sAsseoir() {
    this.bloque = true;
    this.perso.body.stop();
    this.perso.body.enable = false; // plus de collisions pendant l'animation
    cacherIndice(this.indiceAction);
    cacherIndice(this.indiceAide);
    const d = SANS_ANIM ? 0 : 1; // multiplie les durées : 0 = instantané

    this.perso.anims.play('marche-' + (this.perso.x < CHAISE.x ? 'droite' : 'gauche'), true);
    // chain() : les animations (tweens) s'enchaînent l'une après l'autre
    this.tweens.chain({
      targets: this.perso,
      tweens: [
        { x: CHAISE.x, y: CHAISE.devant, duration: 300 * d },
        {
          // Le saut : on passe derrière le dossier, le corps disparaît
          y: CHAISE.assis, duration: 250 * d, ease: 'Back.easeOut',
          onStart: () => {
            this.perso.anims.stop();
            this.perso.setFrame(DIRECTIONS.haut * 3); // de dos, immobile
            this.perso.setDepth(CHAISE.profondeur);
          },
        },
      ],
      onComplete: () => this.plongerVersEcran(d),
    });
  }

  plongerVersEcran(d) {
    const cam = this.cameras.main;
    this.time.delayedCall(250 * d, () => {
      cam.pan(ECRANS.x, ECRANS.y, 900 * d, 'Sine.easeInOut');
      cam.zoomTo(ECRANS.zoom, 900 * d, 'Sine.easeInOut');
      // Quand le zoom est fini : l'écran du PC prend toute la page
      this.time.delayedCall(900 * d, () => ouvrirOS(() => this.seLever(d)));
    });
  }

  // Raccourci du recruteur pressé : le perso est déjà assis, la caméra déjà sur l'écran.
  // En éteignant le PC, il se relève comme d'habitude et on peut visiter la chambre.
  raccourciPC() {
    this.perso.body.enable = false;
    this.perso.setPosition(CHAISE.x, CHAISE.assis).setFrame(DIRECTIONS.haut * 3).setDepth(CHAISE.profondeur);
    this.cameras.main.centerOn(ECRANS.x, ECRANS.y).setZoom(ECRANS.zoom);
    ouvrirOS(() => this.seLever(SANS_ANIM ? 0 : 1));
  }

  // Retour depuis l'OS : la caméra recule, le perso descend de la chaise
  seLever(d) {
    const cam = this.cameras.main;
    cam.pan(this.scale.width / 2, this.scale.height / 2, 600 * d, 'Sine.easeInOut');
    cam.zoomTo(1, 600 * d, 'Sine.easeInOut');
    this.tweens.add({
      targets: this.perso,
      y: CHAISE.devant,
      delay: 600 * d,
      duration: 200 * d,
      onComplete: () => {
        this.perso.setFrame(DIRECTIONS.bas * 3);
        this.direction = 'bas';
        this.perso.body.enable = true;
        this.perso.body.reset(this.perso.x, this.perso.y); // recale la boîte de collision
        this.oublierTouches();
        this.dernierMouvement = this.time.now;
        this.bloque = false;
      },
    });
  }
}

import Phaser from 'phaser';
import { creerIndice, afficherIndice, cacherIndice, touche } from '../ui/indices.js';
import { ouvrirOS } from '../os/os.js';
import { dire } from '../ui/dialogue.js';
import { montrerAccueil } from '../ui/accueil.js';
import { croix, estTactile } from '../ui/manette.js';
import { choisirReveil } from '../ui/menu-lit.js';
import { ambiance, IMAGES } from '../systems/ambiance.js';
import { CRENEAUX } from '../systems/ambiance-regles.js';
import DragonBallNightGlow from '../entities/DragonBallNightGlow.js';
import Television from '../entities/Television.js';
import EmoteJojo from '../entities/EmoteJojo.js';
import { choisirTenueMenu } from '../ui/menu-dressing.js';
import { TENUES, choisirTenue, tenueActuelle, surChangementTenue } from '../systems/tenues.js';
import { PLANCHE_POSE_JOJO, POSE_JOJO } from '../systems/medias.js';
import { MEUBLES, INTERACTIONS, ECRAN_TELE, LIMITES, PIEDS, CADRE, profondeurMeuble } from './chambre-plan.js';
import dialogues from '../../content/dialogues.json'; // les répliques, hors du code
import objets from '../../content/objets.json';       // les bulles des objets (façon Pokémon)

// Numéros des tuiles dans tileset-chambre.png (128×16 : une rangée de cases 16×16)
const TUILE = {
  PARQUET_A: 0,
  PARQUET_B: 1,
  MUR_HAUT: 2,   // poutre en bois
  MUR_MILIEU: 3, // bleu marine
  MUR_BAS: 4,    // liseré blanc + turquoise
};

const DOSSIER = 'assets/sprites/chambre/';

// Perso : planche 48×96 = 4 lignes (directions) × 3 colonnes (immobile, pas A, pas B)
// Numéro d'image = ligne × 3 + colonne
const DIRECTIONS = { bas: 0, haut: 1, gauche: 2, droite: 3 };
const VITESSE = 60; // pixels par seconde

// ---------- Ambiances (heure + saison) ----------
// Les images d'ambiance (src/assets/ambiances/, 224×176) remplacent le décor dessiné.
// Pour que le perso passe toujours DERRIÈRE les meubles, chaque meuble à collision reçoit
// un « découpage » de l'image d'ambiance à sa forme (même pixels que le fond, à sa profondeur).
// Teinte du perso selon la phase : il prend la lumière de la pièce
const TEINTES = { morning: 0xf4f0ff, day: 0xffffff, evening: 0xffe8dc, night: 0x9ca4d4 };
const VERIF_HORLOGE = 30000; // ms entre deux coups d'œil à l'horloge
const FONDU_HEURE = 350;     // ms, changement d'heure automatique (×2 : noir puis retour)
const FONDU_SOMMEIL = 250;   // ms, le lit (×2 ≈ 500 ms au total)
// Boule de cristal (meuble blanc en bas à droite) : centre et profondeur (meuble = 167.5)
const BOULE = { x: 159, y: 152, profondeur: 168 };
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
    // Une planche de marche par tenue du dressing (tenues-regles.js) : copiée dans « perso-tenue »
    for (const t of TENUES) this.load.image('tenue:' + t.id, t.planche);
    this.load.image('pose-jojo', PLANCHE_POSE_JOJO);
    // La bulle « ! » contient 2 images de 12×14 côte à côte → spritesheet
    this.load.spritesheet('bulle', DOSSIER + 'bulle_exclamation.png', {
      frameWidth: 12,
      frameHeight: 14,
    });
    // Toutes les ambiances d'un coup (~15 Ko chacune) : pas d'attente au changement d'heure
    for (const [cle, url] of Object.entries(IMAGES)) this.load.image('ambiance:' + cle, url);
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
    this.meubles = []; // [{ nom, x, y, image }] des meubles à collision (pour les ambiances)

    // setOrigin(0, 0) : on place l'image par son coin haut-gauche (par défaut : son centre)
    this.add.image(0, 0, 'decor_sous').setOrigin(0, 0); // poutre, soleil, ombres

    // Groupe « statique » : des boîtes qui ne bougent jamais (les meubles)
    this.obstacles = this.physics.add.staticGroup();
    for (const [nom, x, y, pieds] of MEUBLES) {
      const image = this.add.image(x, y, nom).setOrigin(0, 0);
      if (pieds) {
        // Profondeur = bas de la trace au sol. Le perso (profondeur = ses pieds)
        // passe devant si ses pieds sont plus bas, derrière sinon.
        // Sans pieds (tapis, porte…) : profondeur 0, toujours derrière lui.
        image.setDepth(profondeurMeuble(y, pieds));
        this.meubles.push({ nom, x, y, image });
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

    this.creerTexturesTenue();
    this.creerPerso();

    this.decorCadre = this.add.image(0, 0, 'decor_cadre').setOrigin(0, 0).setDepth(1000); // bordures + lucarne, par-dessus tout

    // Ambiance : fond (au-dessus du décor dessiné, sous les meubles à collision), lumière de la boule
    this.fond = this.add.image(0, 0, '__DEFAULT').setOrigin(0, 0).setDepth(1).setVisible(false);
    this.boule = new DragonBallNightGlow(this, BOULE);
    // La télé : juste au-dessus de la commode (le perso ne peut jamais passer devant l'écran)
    const [, , yCommode, piedsCommode] = MEUBLES.find(([nom]) => nom === 'commode_tv');
    this.tele = new Television(this, { ecran: ECRAN_TELE, profondeur: profondeurMeuble(yCommode, piedsCommode) + 0.1 });
    this.appliquerAmbiance(ambiance.etat());
    // Le lit gère sa propre transition ; l'horloge, elle, fait un fondu doux
    const desabonner = ambiance.surChangement((etat, avant, raison) => {
      if (raison !== 'lit') this.transitionAmbiance(etat);
    });
    // Coup d'œil à l'horloge (minuteur Phaser : arrêté tout seul avec la scène)
    this.time.addEvent({ delay: VERIF_HORLOGE, loop: true, callback: () => ambiance.verifier() });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, desabonner);

    // Indices HTML : « E / Espace » près du perso, et l'aide si on ne bouge pas
    this.indiceAction = creerIndice('indice-action');
    this.indiceAide = creerIndice('indice-aide');
    this.indiceAide.setAttribute('role', 'status'); // lu par les lecteurs d'écran
    this.dernierMouvement = this.time.now; // horloge de Phaser, en ms
    this.bloque = true; // true pendant l'accueil, un dialogue ou quand l'OS est ouvert

    // Émote JoJo-dachi (J O J O) : seulement quand on peut bouger le perso (pas d'OS, de dialogue, de menu)
    this.emote = new EmoteJojo(this, this.perso, () => !this.bloque && this.perso.body.enable);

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

  // ---------- Tenues (dressing) ----------
  // Deux textures « vivantes » : perso-tenue (marche, cases 24×32) et pose-tenue (JoJo-dachi, 32×32).
  // Ce sont des canvas ; changer de tenue = y recopier la planche de la tenue, et toutes les
  // animations (qui pointent vers ces textures) suivent aussitôt, sans rien recréer.
  creerTexturesTenue() {
    const image = (cle) => this.textures.get(cle).getSourceImage();
    this.planchesMarche = Object.fromEntries(TENUES.map((t) => [t.id, image('tenue:' + t.id)]));
    const planche = (largeur, hauteur, cle, frameWidth, frameHeight, dessiner) => {
      const canvas = document.createElement('canvas');
      canvas.width = largeur;
      canvas.height = hauteur;
      dessiner(canvas, tenueActuelle());
      this.textures.addSpriteSheet(cle, canvas, { frameWidth, frameHeight });
      return { canvas, cle, dessiner };
    };
    const vider = (c) => {
      const ctx = c.getContext('2d');
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, c.width, c.height);
      return ctx;
    };
    const { largeur: PL, hauteur: H24, images: PN } = POSE_JOJO;
    const { largeur: L, hauteur: H } = CADRE;
    const PH = H; // la pose (32×24) est posée en bas d'une case 32×32 : mêmes pieds que la marche
    this.planchesTenue = [
      planche(L * 3, H * 4, 'perso-tenue', L, H, (c, id) => vider(c).drawImage(this.planchesMarche[id], 0, 0)),
      // La pose JoJo-dachi n'est dessinée qu'en tenue Classique. Les autres tenues gardent leur
      // image de face (avec l'aura et les ゴゴゴ) : jamais de perso dans la mauvaise tenue.
      planche(PL * PN, PH, 'pose-tenue', PL, PH, (c, id) => {
        const ctx = vider(c);
        if (id === 'classique') ctx.drawImage(image('pose-jojo'), 0, PH - H24);
        else for (let i = 0; i < PN; i++) ctx.drawImage(this.planchesMarche[id], 0, 0, L, H, i * PL + (PL - L) / 2, 0, L, H);
      }),
    ];
    const desabonner = surChangementTenue((id) => {
      for (const { canvas, cle, dessiner } of this.planchesTenue) {
        dessiner(canvas, id);
        this.textures.get(cle).source[0].update(); // renvoie les nouveaux pixels à la carte graphique
      }
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, desabonner);
  }

  creerPerso() {
    // Une animation de marche par direction : pas A, immobile, pas B, immobile…
    for (const [nom, ligne] of Object.entries(DIRECTIONS)) {
      const i = ligne * 3;
      this.anims.create({
        key: 'marche-' + nom,
        frames: this.anims.generateFrameNumbers('perso-tenue', { frames: [i + 1, i, i + 2, i] }),
        frameRate: 8,
        repeat: -1,
      });
    }

    // Sprite avec physique. Origine (0.5, 1) = le point de référence est sous ses pieds
    this.perso = this.physics.add.sprite(86, 116, 'perso-tenue', 0).setOrigin(0.5, 1);
    // Boîte de collision = seulement les pieds (10×5 px), pas la tête (chambre-plan.js)
    this.perso.body.setSize(PIEDS.largeur, PIEDS.hauteur).setOffset(PIEDS.dx, PIEDS.dy);

    // Zone où les pieds peuvent aller : le parquet (sous les 3 rangées de mur)
    this.physics.world.setBounds(...LIMITES);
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
    if (this.emote.active) {
      // Pendant la pose : une touche de déplacement l'annule et rend la main tout de suite
      const bouge = [t.LEFT, t.RIGHT, t.UP, t.DOWN, t.Z, t.Q, t.S, t.D].some((k) => k.isDown) || croix.vx || croix.vy;
      if (!bouge) return;
      this.emote.arreter();
    }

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
    const texte = typeof cible.texte === 'function' ? cible.texte(this) : cible.texte;
    if (estTactile()) {
      afficherIndice(this.indiceAction, this, touche('A'), x, y - 34, `${texte} : bouton A`);
    } else {
      afficherIndice(this.indiceAction, this,
        `${touche('E')} / ${touche('espace')}`, x, y - 34, `${texte} : E ou Espace`);
    }

    // JustDown = vrai une seule fois par appui (pas en continu si on garde la touche)
    const { E, SPACE } = this.touches;
    if (Phaser.Input.Keyboard.JustDown(E) || Phaser.Input.Keyboard.JustDown(SPACE) || a) {
      this.interagir(cible);
    }
  }

  interagir({ nom, bulle }) {
    if (nom === 'pc') this.parler('pc', () => this.sAsseoir());
    else if (nom === 'lit') this.seReposer();
    else if (nom === 'tele') this.tele.basculer();
    else if (nom === 'dressing') this.ouvrirDressing();
    else if (bulle) this.decrire(nom);
  }

  // Bulle façon Pokémon (sans portrait) : texte de content/objets.json, le perso est figé
  decrire(cle) {
    const lignes = objets[cle];
    if (!Array.isArray(lignes) || !lignes.length) return;
    this.figer();
    dire(this, lignes, () => this.reprendre(), { portrait: false });
  }

  // Le dressing : menu des tenues, puis la tenue s'applique partout (chambre + OS)
  async ouvrirDressing() {
    this.figer();
    const id = await choisirTenueMenu(this, this.planchesMarche);
    if (id) choisirTenue(id); // tenues.js prévient la chambre ET l'OS (et retient le choix)
    this.reprendre();
  }

  // Perso immobile, indices cachés (dialogue, menu…)
  figer() {
    this.bloque = true;
    this.perso.body.stop();
    this.perso.anims.stop();
    this.perso.setFrame(DIRECTIONS[this.direction] * 3);
    cacherIndice(this.indiceAction);
    cacherIndice(this.indiceAide);
  }

  // Rend la main au joueur, sans rejouer la touche qui a fermé le dialogue ou le menu
  reprendre() {
    this.oublierTouches();
    this.dernierMouvement = this.time.now;
    this.bloque = false;
  }

  // ---------- Ambiances ----------
  // Montre l'ambiance tout de suite (sans transition)
  appliquerAmbiance(etat) {
    const image = etat.image;
    if (image) {
      const cle = 'ambiance:' + image.cle;
      this.fond.setTexture(cle).setVisible(true);
      for (const m of this.meubles) m.image.setTexture(this.decoupe(cle, m.nom, m.x, m.y));
      this.decorCadre.setTexture(this.decoupe(cle, 'decor_cadre', 0, 0));
    } else {
      // Pas d'image pour ce créneau : la chambre dessinée d'origine
      this.fond.setVisible(false);
      for (const m of this.meubles) m.image.setTexture(m.nom);
      this.decorCadre.setTexture('decor_cadre');
    }
    this.perso.setTint(TEINTES[etat.phase] ?? 0xffffff);
    this.boule.regler(etat.isNight); // universel : toutes les nuits, tous les thèmes
    this.tele.regler(etat.isNight);  // la lumière de la télé : la nuit seulement
  }

  // Découpe dans le fond la forme d'un sprite (ses pixels opaques), une seule fois par paire
  decoupe(cleFond, nomSprite, x, y) {
    const cle = `${cleFond}|${nomSprite}`;
    if (this.textures.exists(cle)) return cle;
    const forme = this.textures.get(nomSprite).getSourceImage();
    const texture = this.textures.createCanvas(cle, forme.width, forme.height);
    const ctx = texture.getContext();
    ctx.drawImage(this.textures.get(cleFond).getSourceImage(), x, y, forme.width, forme.height, 0, 0, forme.width, forme.height);
    ctx.globalCompositeOperation = 'destination-in'; // ne garde que là où le sprite est opaque
    ctx.drawImage(forme, 0, 0);
    texture.refresh();
    return cle;
  }

  // Fondu au noir, changement au milieu, retour. d = durée d'un demi-fondu (ms)
  fondu(d, couleur, auMilieu, ensuite) {
    const cam = this.cameras.main;
    if (SANS_ANIM || d === 0) {
      auMilieu();
      if (ensuite) ensuite();
      return;
    }
    cam.fadeOut(d, couleur[0], couleur[1], couleur[2]);
    cam.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      auMilieu();
      cam.fadeIn(d, couleur[0], couleur[1], couleur[2]);
      if (ensuite) cam.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, ensuite);
    });
  }

  // Changement d'heure (ou de saison) pendant la visite
  transitionAmbiance(etat) {
    this.fondu(FONDU_HEURE, [24, 20, 37], () => this.appliquerAmbiance(ambiance.etat() ?? etat));
  }

  // Le lit : « Se reposer jusqu'à… » puis petit fondu de sommeil
  async seReposer() {
    this.bloque = true;
    this.perso.body.stop();
    this.perso.anims.stop();
    this.perso.setFrame(DIRECTIONS[this.direction] * 3);
    cacherIndice(this.indiceAction);
    cacherIndice(this.indiceAide);

    const etat = ambiance.etat();
    const maintenant = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
    const choix = [
      ...CRENEAUX.map((c) => ({
        id: c.id,
        label: c.nom,
        detail: `${String(c.heureLit).padStart(2, '0')} h 00`,
        actuel: etat.forceParLit && etat.creneau === c.id,
      })),
      { id: 'reel', label: 'Heure réelle', detail: `Il est ${maintenant}`, actuel: !etat.forceParLit },
    ];
    const id = await choisirReveil(this, choix);
    const reprendre = () => {
      this.oublierTouches();
      this.dernierMouvement = this.time.now;
      this.bloque = false;
    };
    if (!id) return reprendre();

    const heure = id === 'reel' ? null : CRENEAUX.find((c) => c.id === id).heureLit;
    this.fondu(FONDU_SOMMEIL, [0, 0, 0], () => {
      ambiance.reposerJusqua(heure); // l'OS est prévenu aussi (même source)
      this.appliquerAmbiance(ambiance.etat());
    }, reprendre);
  }

  // 1. marche jusque devant la chaise  2. petit saut dessus  3. la caméra plonge vers l'écran
  sAsseoir() {
    this.tele.eteindre(); // on éteint la télé avant de se mettre au travail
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
        // Recale la boîte de collision sur les pieds. PAS body.reset() : dans Phaser 4.2, reset()
        // place la boîte au coin haut-gauche du sprite (sa tête) en ignorant setOffset, soit
        // 19 px trop haut pendant une image.
        this.perso.body.stop();
        this.perso.body.updateFromGameObject();
        this.oublierTouches();
        this.dernierMouvement = this.time.now;
        this.bloque = false;
      },
    });
  }
}

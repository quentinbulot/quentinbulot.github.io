// Plan de la chambre (src/scenes/chambre-plan.js) : collisions, profondeurs, zones d'interaction.
// Garde-fous du bug du 7 déc (le perso semblait monter sur les meubles / passer derrière la télé).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MEUBLES, INTERACTIONS, LIMITES, PIEDS, CADRE, profondeurMeuble } from '../src/scenes/chambre-plan.js';
import objets from '../content/objets.json' with { type: 'json' };

// Boîtes de collision au sol, en coordonnées de la chambre
const OBSTACLES = MEUBLES.filter(([, , , p]) => p).map(([nom, x, y, [dx, dy, l, h]]) => ({ nom, x: x + dx, y: y + dy, l, h }));
const [BX, BY, BL, BH] = LIMITES;

// Boîte des pieds quand les pieds du perso sont en (x, y) (origine 0.5, 1 : x = milieu, y = bas)
const pieds = (x, y) => ({ x: x - CADRE.largeur / 2 + PIEDS.dx, y: y - CADRE.hauteur + PIEDS.dy, l: PIEDS.largeur, h: PIEDS.hauteur });
const chevauche = (a, b) => a.x < b.x + b.l && b.x < a.x + a.l && a.y < b.y + b.h && b.y < a.y + a.h;
function libre(x, y) {
  const p = pieds(x, y);
  if (p.x < BX || p.y < BY || p.x + p.l > BX + BL || p.y + p.h > BY + BH) return false;
  return !OBSTACLES.some((o) => chevauche(p, o));
}

test('les pieds du perso sont une boîte de 10×5 collée au bas de son image', () => {
  assert.equal(PIEDS.dy + PIEDS.hauteur, CADRE.hauteur);
  assert.equal(PIEDS.dx * 2 + PIEDS.largeur, CADRE.largeur);
});

test('chaque zone d\'interaction a au moins une place libre pour les pieds', () => {
  for (const { nom, zone: [zx, zy, l, h] } of INTERACTIONS) {
    let trouve = false;
    for (let x = zx; x <= zx + l && !trouve; x++) for (let y = zy; y <= zy + h && !trouve; y++) trouve = libre(x, y);
    assert.ok(trouve, `zone « ${nom} » inaccessible`);
  }
});

test('colonne de droite (étagère, chaussures, dressing) : aucune fente entre les meubles', () => {
  const o = (nom) => OBSTACLES.find((b) => b.nom === nom);
  assert.equal(o('etagere').y + o('etagere').h, o('meuble_chaussures').y);
  assert.equal(o('meuble_chaussures').y + o('meuble_chaussures').h, o('dressing').y);
  assert.equal(o('dressing').y + o('dressing').h, BY + BH); // jusqu'au mur du bas
});

test('profondeur : derrière un meuble tant que les pieds ne sont pas sous toute sa trace', () => {
  for (const [nom, , y, p] of MEUBLES.filter(([, , , p]) => p)) {
    const haut = y + p[1];
    const bas = y + p[1] + p[3];
    const d = profondeurMeuble(y, p);
    assert.ok(haut < d, `${nom} : pieds au ras du haut → derrière`);
    assert.ok(bas - 1 < d, `${nom} : pieds à côté du meuble → derrière`);
    assert.ok(bas > d, `${nom} : pieds sous le meuble → devant`);
  }
});

test('chaque objet « bulle » a son texte dans content/objets.json', () => {
  for (const { nom } of INTERACTIONS.filter((i) => i.bulle)) {
    assert.ok(Array.isArray(objets[nom]) && objets[nom].length > 0, `texte manquant : ${nom}`);
    for (const ligne of objets[nom]) assert.ok(ligne.length <= 110, `${nom} : phrase trop longue pour la bulle`);
  }
});

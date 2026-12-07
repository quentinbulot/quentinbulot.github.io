// Tenues du dressing (tenues-regles.js) : données + fichiers PNG au bon format.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { TENUES, TENUE_PAR_DEFAUT, PLANCHE, PORTRAIT, POSE, lireTenue, trouverTenue } from '../src/systems/tenues-regles.js';

// Largeur / hauteur d'un PNG : lues dans son en-tête (octets 16 à 23), sans dépendance
const taillePng = (chemin) => {
  const b = readFileSync(chemin);
  return { largeur: b.readUInt32BE(16), hauteur: b.readUInt32BE(20), couleur: b[25] };
};
const fichier = (url) => new URL('../public/' + url, import.meta.url);

test('exactement 5 tenues, Classique en premier, ids uniques', () => {
  assert.deepEqual(TENUES.map((t) => t.id), ['classique', 'carreaux', 'jaune', 'diable', 'noel']);
  assert.equal(TENUE_PAR_DEFAUT, 'classique');
  assert.equal(new Set(TENUES.map((t) => t.id)).size, TENUES.length);
});

test('Classique : sa planche convertie, au même format que les autres', () => {
  assert.equal(trouverTenue('classique').planche, 'assets/sprites/perso/tenues/avatar-tenue-classique.png');
});

test('chaque tenue dit où est sa tête (avatar 14×14 de la messagerie, dans la case 24×32)', () => {
  for (const t of TENUES) {
    assert.ok(t.tete.x >= 0 && t.tete.x + 14 <= PLANCHE.image.largeur, t.id);
    assert.ok(t.tete.y >= 0 && t.tete.y + 14 <= PLANCHE.image.hauteur, t.id);
  }
});

for (const t of TENUES) {
  test(`${t.nom} : planche, pose JoJo et portrait aux bons formats`, () => {
    for (const url of [t.planche, t.portrait, t.pose]) assert.ok(existsSync(fichier(url)), url + ' manque');
    const po = taillePng(fichier(t.pose));
    assert.deepEqual([po.largeur, po.hauteur], [POSE.largeur, POSE.hauteur], 'pose JoJo');
    const p = taillePng(fichier(t.planche));
    assert.deepEqual([p.largeur, p.hauteur], [PLANCHE.largeur, PLANCHE.hauteur]);
    const q = taillePng(fichier(t.portrait));
    assert.deepEqual([q.largeur, q.hauteur], [PORTRAIT.largeur, PORTRAIT.hauteur]);
    assert.equal(q.couleur, 6, 'portrait en RGBA (fond transparent)');
  });
}

test('lireTenue : une ancienne tenue supprimée (ou rien) redevient Classique', () => {
  for (const vieille of ['jojo', 'streetwear', 'techwear', null, '', 'n importe quoi']) {
    assert.equal(lireTenue(vieille), 'classique');
  }
  assert.equal(lireTenue('diable'), 'diable');
});

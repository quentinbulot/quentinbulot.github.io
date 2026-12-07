// Tests des règles d'ambiance : npm test (node --test, rien à installer)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  themePour, creneauPour, resoudreImage, indexerImages, lireNomImage, lireDebug, creerAmbiance,
} from '../src/systems/ambiance-regles.js';

const le = (mois, jour, heure = 12) => new Date(2026, mois - 1, jour, heure, 0);

test('saison : Noël du 1er au 31 décembre, sinon default', () => {
  assert.equal(themePour(le(11, 30)), 'default');
  assert.equal(themePour(le(12, 1, 0)), 'noel');
  assert.equal(themePour(le(12, 7)), 'noel');
  assert.equal(themePour(le(12, 31, 23)), 'noel');
  assert.equal(themePour(new Date(2027, 0, 1, 0, 0)), 'default');
  assert.equal(themePour(le(7, 14)), 'default');
});

test('saison : une période peut passer le Nouvel An, la première qui correspond gagne', () => {
  const periodes = [
    { theme: 'halloween', debut: { mois: 10, jour: 31 }, fin: { mois: 10, jour: 31 } },
    { theme: 'hiver', debut: { mois: 12, jour: 20 }, fin: { mois: 1, jour: 6 } },
  ];
  assert.equal(themePour(le(12, 19), periodes), 'default');
  assert.equal(themePour(le(12, 20), periodes), 'hiver');
  assert.equal(themePour(le(1, 6), periodes), 'hiver');
  assert.equal(themePour(le(1, 7), periodes), 'default');
  assert.equal(themePour(le(10, 31), periodes), 'halloween');
});

test('créneaux : bornes exactes [début, fin[', () => {
  const attendu = {
    0: '18h_7h', 6: '18h_7h', 7: '7h_11h', 10: '7h_11h', 11: '11h_16h', 15: '11h_16h',
    16: '16h_18h', 17: '16h_18h', 18: '18h_7h', 23: '18h_7h',
  };
  for (const [h, id] of Object.entries(attendu)) assert.equal(creneauPour(Number(h)).id, id, `${h} h`);
  assert.equal(creneauPour(10.99).id, '7h_11h'); // 10 h 59
  assert.equal(creneauPour(24).id, '18h_7h');    // minuit
});

test('créneaux : phase et isNight', () => {
  assert.deepEqual([8, 13, 17, 22].map((h) => creneauPour(h).phase), ['morning', 'day', 'evening', 'night']);
  assert.deepEqual([8, 13, 17, 22, 3].map((h) => creneauPour(h).isNight), [false, false, false, true, true]);
});

test('images : noms, variante _1 préférée, planche de déco ignorée', () => {
  assert.deepEqual(lireNomImage('chambre-noel-18h_7h_1.png'), { theme: 'noel', creneau: '18h_7h', variante: 1 });
  assert.deepEqual(lireNomImage('chambre-7h_11h.png'), { theme: 'default', creneau: '7h_11h', variante: null });
  assert.equal(lireNomImage('décoration-noel.png'), null);
  const index = indexerImages({
    '../a/chambre-18h_7h_2.png': 'nuit2', '../a/chambre-18h_7h_1.png': 'nuit1',
    '../a/chambre-noel-7h_11h.png': 'noelMatin', '../a/décoration-noel.png': 'planche',
  });
  assert.deepEqual(index, { 'default/18h_7h': 'nuit1', 'noel/7h_11h': 'noelMatin' });
});

test('images : repli sur le thème default, puis sur la chambre d’origine', () => {
  const index = { 'default/7h_11h': 'm', 'noel/7h_11h': 'nm', 'default/18h_7h': 'n' };
  assert.equal(resoudreImage('7h_11h', 'noel', index).url, 'nm');
  assert.equal(resoudreImage('18h_7h', 'noel', index).url, 'n');       // pas de nuit de Noël → default
  assert.equal(resoudreImage('18h_7h', 'noel', index).theme, 'default');
  assert.equal(resoudreImage('11h_16h', 'noel', index), null);          // rien → chambre dessinée
  assert.equal(resoudreImage('7h_11h', 'halloween', index).url, 'm');   // thème inconnu → default
});

test('debug : ?hour=22&theme=noel', () => {
  assert.deepEqual(lireDebug('?hour=22&theme=noel'), { heure: 22, theme: 'noel' });
  assert.deepEqual(lireDebug('?theme=default'), { theme: 'default' });
  assert.deepEqual(lireDebug('?hour=abc&theme=<script>'), {});
  const a = creerAmbiance({ maintenant: () => le(12, 7, 9), debug: { heure: 17, theme: 'default' } });
  assert.equal(a.etat().creneau, '16h_18h');
  assert.equal(a.etat().theme, 'default');
});

test('lit : force l’heure pour la session, garde la saison, puis revient à l’heure réelle', () => {
  let date = le(12, 7, 9); // 9 h, en décembre
  const a = creerAmbiance({ maintenant: () => date, images: { 'noel/18h_7h': 'nuit' } });
  const vus = [];
  const desabonner = a.surChangement((e, avant, raison) => vus.push([avant.creneau, e.creneau, raison]));
  assert.equal(a.etat().phase, 'morning');

  const nuit = a.reposerJusqua(22);
  assert.equal(nuit.isNight, true);
  assert.equal(nuit.theme, 'noel');
  assert.equal(nuit.forceParLit, true);
  assert.equal(nuit.image.url, 'nuit');

  date = le(12, 7, 14); // l'heure réelle avance : le lit garde la main
  assert.equal(a.verifier().creneau, '18h_7h');

  assert.equal(a.reposerJusqua(null).creneau, '11h_16h'); // « Heure réelle »
  assert.deepEqual(vus, [['7h_11h', '18h_7h', 'lit'], ['18h_7h', '11h_16h', 'lit']]);

  desabonner();
  a.reposerJusqua(8);
  assert.equal(vus.length, 2); // plus prévenu après désabonnement
});

test('horloge : prévient seulement au changement de créneau', () => {
  let date = le(12, 7, 17);
  const a = creerAmbiance({ maintenant: () => date });
  let n = 0;
  a.surChangement(() => n++);
  date = new Date(2026, 11, 7, 17, 59);
  a.verifier();
  assert.equal(n, 0);
  date = le(12, 7, 18);
  assert.equal(a.verifier().isNight, true);
  assert.equal(n, 1);
});

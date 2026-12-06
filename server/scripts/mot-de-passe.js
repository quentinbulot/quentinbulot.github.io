// Prépare la connexion admin : demande ton mot de passe et affiche les 2 lignes à coller dans server/.env.
// Lancement (dans server/) : npm run admin:mdp
// Le mot de passe n'est jamais enregistré : seule son empreinte (hachage) va dans .env.
import { randomBytes, scryptSync } from 'node:crypto';

// Saisie masquée : on lit le clavier touche par touche (mode « raw ») et on affiche une * par caractère
function demanderMasque(question) {
  return new Promise((resolve) => {
    process.stdout.write(question);
    let mdp = '';
    process.stdin.setRawMode(true);
    process.stdin.setEncoding('utf8');
    process.stdin.on('data', (touches) => {
      for (const c of touches) {
        if (c === '\r' || c === '\n') {          // Entrée : fini
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write('\n');
          return resolve(mdp);
        } else if (c === '\u0003') {             // Ctrl+C : on quitte
          process.stdout.write('\n');
          process.exit(1);
        } else if (c === '\b' || c === '\u007f') { // Retour arrière : on enlève 1 caractère et 1 étoile
          if (mdp) { mdp = mdp.slice(0, -1); process.stdout.write('\b \b'); }
        } else if (c >= ' ') {                   // caractère normal
          mdp += c;
          process.stdout.write('*');
        }
      }
    });
  });
}

const mdp = await demanderMasque('Mot de passe admin (12 caractères min.) : ');
if (mdp.length < 12) {
  console.log('Trop court : relance avec au moins 12 caractères.');
  process.exit(1);
}
// Sel aléatoire : deux mots de passe identiques donnent deux empreintes différentes
const sel = randomBytes(16).toString('hex');
const empreinte = scryptSync(mdp, sel, 64).toString('hex'); // scrypt : lent exprès, contre la force brute
console.log('\nCopie ces 2 lignes à la fin de server/.env (et ne les montre à personne) :\n');
console.log(`ADMIN_HASH=${sel}:${empreinte}`);
console.log(`JWT_SECRET=${randomBytes(32).toString('hex')}`); // clé qui signe les jetons de connexion

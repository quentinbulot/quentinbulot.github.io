// Route POST /api/contact : le formulaire Contact de l'OS m'envoie un mail via Resend.
// (Render gratuit bloque le SMTP : on passe par l'API HTTP de Resend, avec fetch natif de Node.)
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';

const router = Router();

// Anti-spam n°1 : 3 envois max par heure et par adresse IP, sinon 429 (Too Many Requests)
const limite = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  message: { erreur: 'Trop de messages envoyés, réessaie dans une heure.' },
});

const EMAIL_VALIDE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // simple, suffisant pour repérer une faute de frappe

router.post('/', limite, async (req, res) => {
  const { email, objet, message, site } = req.body ?? {};

  // Anti-spam n°2 : « site » est un champ caché (pot de miel). Un humain ne le voit pas, un robot le remplit.
  // On répond « ok » pour ne pas lui apprendre qu'il est démasqué, mais on n'envoie rien.
  if (site) return res.json({ ok: true });

  // Validation : on ne fait JAMAIS confiance à ce qui vient du navigateur
  if (typeof email !== 'string' || !EMAIL_VALIDE.test(email) || email.length > 200) {
    return res.status(400).json({ erreur: 'Adresse e-mail invalide.' });
  }
  if (typeof message !== 'string' || message.trim().length < 10 || message.length > 5000) {
    return res.status(400).json({ erreur: 'Le message doit faire entre 10 et 5000 caractères.' });
  }
  const sujet = typeof objet === 'string' && objet.trim() ? objet.trim().slice(0, 150) : 'Sans objet';

  // Envoi via l'API Resend. Les secrets viennent de .env (jamais écrits dans le code).
  try {
    const reponse = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Portfolio <onboarding@resend.dev>', // expéditeur de test Resend (pas besoin de domaine)
        to: process.env.CONTACT_EMAIL,             // ma boîte (celle du compte Resend)
        reply_to: email,                           // « Répondre » dans Gmail → répond au visiteur
        subject: `[Portfolio] ${sujet}`,
        text: `De : ${email}\n\n${message}`,      // texte brut : pas de HTML injecté dans mon mail
      }),
    });
    if (!reponse.ok) throw new Error(`Resend ${reponse.status} : ${await reponse.text()}`);
    res.json({ ok: true });
  } catch (err) {
    // Resend injoignable ou clé refusée : détail dans les logs, message simple pour le visiteur
    console.error('Envoi du mail impossible →', err.message);
    res.status(502).json({ erreur: "Le message n'a pas pu partir. Écris-moi directement par mail." });
  }
});

export default router;

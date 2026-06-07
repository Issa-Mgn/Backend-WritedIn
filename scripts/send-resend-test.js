import { Resend } from 'resend';
import fs from 'node:fs/promises';
import path from 'node:path';
import { env } from '../src/config/env.js';

const testEmail = process.env.TEST_EMAIL || 'miganissa334@gmail.com';
const from = process.env.RESEND_TEST_FROM || env.mail.from || 'WritedIn <onboarding@resend.dev>';
const logoPath = path.resolve(process.cwd(), '../writedin/src/assets/img-png.png');

if (!env.mail.resendApiKey) {
  console.error('RESEND_API_KEY est manquant dans server/.env');
  process.exit(1);
}

const resend = new Resend(env.mail.resendApiKey);
const logo = await fs.readFile(logoPath);

const response = await resend.emails.send({
  from,
  to: testEmail,
  replyTo: env.mail.replyTo || 'miganissa334@gmail.com',
  subject: 'Test WritedIn avec Resend',
  html: `
    <div style="font-family: Arial, sans-serif; line-height: 1.6;">
      <img src="cid:writedin-logo" width="72" height="72" alt="WritedIn" style="display:block;border-radius:16px;margin-bottom:18px;">
      <h1>Resend fonctionne avec WritedIn</h1>
      <p>Si tu lis ce message, l'envoi test est bien connecte.</p>
      <p>Prochaine etape: verifier un domaine quand ce sera possible.</p>
    </div>
  `,
  text: "Resend fonctionne avec WritedIn. Si tu lis ce message, l'envoi test est bien connecte.",
  attachments: [
    {
      filename: 'writedin-logo.png',
      content: logo,
      contentType: 'image/png',
      contentId: 'writedin-logo',
    },
  ],
});

if (response.error) {
  console.error('Erreur Resend:', response.error.message || response.error);
  process.exit(1);
}

console.log('Email test envoye avec succes.');
console.log(`Destinataire: ${testEmail}`);
console.log(`ID Resend: ${response.data?.id || 'non fourni'}`);

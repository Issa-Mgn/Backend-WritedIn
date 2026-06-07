import { Resend } from 'resend';
import { env } from '../config/env.js';
import { getFirebaseAdmin } from '../config/firebaseAdmin.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => {
  if (typeof email !== 'string') return null;

  const normalized = email.trim().toLowerCase();
  return emailPattern.test(normalized) ? normalized : null;
};

const chunk = (items, size) => {
  const chunks = [];

  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }

  return chunks;
};

const getOptedInUserEmails = async () => {
  const firebase = getFirebaseAdmin();
  const recipients = new Map();
  let pageToken;

  do {
    const page = await firebase.auth().listUsers(1000, pageToken);

    for (const user of page.users) {
      const email = normalizeEmail(user.email);

      if (!email || user.disabled) {
        continue;
      }

      const settings = await firebase.firestore().collection('settings').doc(user.uid).get();
      const hasMarketingConsent = settings.exists && settings.data()?.marketingEmails === true;

      if (hasMarketingConsent) {
        recipients.set(email, {
          email,
          displayName: user.displayName || null,
          uid: user.uid,
        });
      }
    }

    pageToken = page.pageToken;
  } while (pageToken);

  return [...recipients.values()];
};

const ensureMailConfig = () => {
  if (!env.mail.resendApiKey) {
    throw new Error('RESEND_API_KEY est manquant.');
  }

  if (!env.mail.from) {
    throw new Error('RESEND_FROM_EMAIL est manquant.');
  }
};

export const broadcastEmailToUsers = async ({ subject, html, text, dryRun = false, testEmail }) => {
  const normalizedTestEmail = normalizeEmail(testEmail);

  if (typeof subject !== 'string' || subject.trim().length < 3) {
    throw new Error('Le sujet doit contenir au moins 3 caracteres.');
  }

  if (!html && !text) {
    throw new Error('Ajoute un contenu html ou text.');
  }

  const recipients = normalizedTestEmail
    ? [{ email: normalizedTestEmail, displayName: 'Test', uid: null }]
    : await getOptedInUserEmails();

  if (dryRun) {
    return {
      dryRun: true,
      recipients: recipients.length,
      sample: recipients.slice(0, 5).map(recipient => recipient.email),
    };
  }

  ensureMailConfig();

  const resend = new Resend(env.mail.resendApiKey);
  const sent = [];
  const failed = [];
  const batches = chunk(recipients, Math.max(1, env.mail.batchSize));

  for (const batch of batches) {
    const results = await Promise.allSettled(
      batch.map(async (recipient) => {
        const response = await resend.emails.send({
          from: env.mail.from,
          to: recipient.email,
          replyTo: env.mail.replyTo || undefined,
          subject: subject.trim(),
          html: html || undefined,
          text: text || undefined,
        });

        if (response.error) {
          throw new Error(response.error.message || 'Erreur Resend inconnue.');
        }

        return {
          email: recipient.email,
          id: response.data?.id || null,
        };
      })
    );

    results.forEach((result, index) => {
      const recipient = batch[index];

      if (result.status === 'fulfilled') {
        sent.push(result.value);
        return;
      }

      failed.push({
        email: recipient.email,
        error: result.reason?.message || 'Erreur inconnue.',
      });
    });
  }

  return {
    dryRun: false,
    recipients: recipients.length,
    sent: sent.length,
    failed: failed.length,
    failures: failed.slice(0, 20),
    sampleIds: sent.slice(0, 5),
  };
};

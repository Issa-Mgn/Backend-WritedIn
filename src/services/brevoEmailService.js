import { BrevoClient } from '@getbrevo/brevo';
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

/**
 * Récupère tous les utilisateurs qui ont consenti aux emails marketing
 * @returns {Promise<Array>}
 */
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

const getBrevoClient = () => {
  if (!env.mail.brevoApiKey) {
    throw new Error('BREVO_API_KEY est manquant.');
  }

  return new BrevoClient({ apiKey: env.mail.brevoApiKey });
};

const ensureMailConfig = () => {
  if (!env.mail.brevoApiKey) {
    throw new Error('BREVO_API_KEY est manquant.');
  }

  if (!env.mail.from) {
    throw new Error('BREVO_FROM_EMAIL est manquant.');
  }
};

/**
 * Envoie un email transactionnel via Brevo à un ou plusieurs destinataires
 * @param {Object} params
 * @param {string} params.subject - Objet de l'email
 * @param {string} params.html - Contenu HTML de l'email
 * @param {string} params.text - Contenu texte de l'email (optionnel)
 * @param {boolean} params.dryRun - Mode test sans envoi réel
 * @param {string} params.testEmail - Email de test (n'envoie qu'à cette adresse)
 * @returns {Promise<Object>}
 */
export const broadcastEmailToUsers = async ({ subject, html, text, dryRun = false, testEmail }) => {
  const normalizedTestEmail = normalizeEmail(testEmail);

  if (typeof subject !== 'string' || subject.trim().length < 3) {
    throw new Error('Le sujet doit contenir au moins 3 caractères.');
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

  const client = getBrevoClient();
  const sent = [];
  const failed = [];
  const batches = chunk(recipients, Math.max(1, env.mail.batchSize || 5));

  // Parser l'email FROM
  const fromMatch = env.mail.from.match(/^(.+?)\s*<(.+)>$/) || [null, 'WritedIn', env.mail.from];
  const senderName = fromMatch[1]?.trim() || 'WritedIn';
  const senderEmail = fromMatch[2]?.trim() || env.mail.from;

  for (const batch of batches) {
    const results = await Promise.allSettled(
      batch.map(async (recipient) => {
        const emailData = {
          sender: { name: senderName, email: senderEmail },
          to: [{ email: recipient.email, name: recipient.displayName || '' }],
          subject: subject.trim(),
          htmlContent: html || undefined,
          textContent: text || undefined,
          tags: ['writedin', 'broadcast'],
        };

        if (env.mail.replyTo) {
          emailData.replyTo = { email: env.mail.replyTo };
        }

        const response = await client.transactionalEmails.sendTransacEmail(emailData);

        return {
          email: recipient.email,
          messageId: response.messageId || null,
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

/**
 * Envoie un email transactionnel simple via Brevo
 * @param {Object} params
 * @param {string} params.to - Email du destinataire
 * @param {string} params.subject - Objet de l'email
 * @param {string} params.html - Contenu HTML
 * @param {string} params.text - Contenu texte (optionnel)
 * @returns {Promise<Object>}
 */
export const sendTransactionalEmail = async ({ to, subject, html, text }) => {
  ensureMailConfig();

  const normalizedTo = normalizeEmail(to);
  if (!normalizedTo) {
    throw new Error('Email destinataire invalide.');
  }

  const client = getBrevoClient();
  
  // Parser l'email FROM
  const fromMatch = env.mail.from.match(/^(.+?)\s*<(.+)>$/) || [null, 'WritedIn', env.mail.from];
  const senderName = fromMatch[1]?.trim() || 'WritedIn';
  const senderEmail = fromMatch[2]?.trim() || env.mail.from;

  const emailData = {
    sender: { name: senderName, email: senderEmail },
    to: [{ email: normalizedTo }],
    subject,
    htmlContent: html || undefined,
    textContent: text || undefined,
    tags: ['writedin', 'transactional'],
  };

  if (env.mail.replyTo) {
    emailData.replyTo = { email: env.mail.replyTo };
  }

  try {
    const response = await client.transactionalEmails.sendTransacEmail(emailData);
    
    return {
      success: true,
      messageId: response.messageId || null,
      to: normalizedTo,
    };
  } catch (error) {
    throw new Error(error.message || 'Impossible d\'envoyer l\'email via Brevo.');
  }
};

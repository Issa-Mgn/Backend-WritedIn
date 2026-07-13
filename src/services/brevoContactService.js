import { BrevoClient } from '@getbrevo/brevo';
import { env } from '../config/env.js';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const normalizeEmail = (email) => {
  if (typeof email !== 'string') return null;

  const normalized = email.trim().toLowerCase();
  return emailPattern.test(normalized) ? normalized : null;
};

const splitDisplayName = (displayName = '') => {
  const parts = String(displayName).trim().split(/\s+/).filter(Boolean);
  const [firstName = '', ...lastNameParts] = parts;

  return {
    firstName,
    lastName: lastNameParts.join(' '),
  };
};

const getBrevoClient = () => {
  if (!env.mail.brevoApiKey) {
    throw new Error('BREVO_API_KEY est manquant.');
  }

  return new BrevoClient({ apiKey: env.mail.brevoApiKey });
};

/**
 * Synchronise un contact avec Brevo
 * @param {Object} params
 * @param {string} params.email - Email de l'utilisateur
 * @param {string} params.displayName - Nom complet de l'utilisateur
 * @param {string} params.uid - Firebase UID
 * @param {boolean} params.marketingOptIn - Consentement marketing
 * @returns {Promise<Object>}
 */
export const syncBrevoContact = async ({ email, displayName, uid, marketingOptIn = false }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    throw new Error('Email utilisateur invalide.');
  }

  const client = getBrevoClient();
  const { firstName, lastName } = splitDisplayName(displayName);

  // Attributs personnalisés Brevo
  const attributes = {
    PRENOM: firstName || '',
    NOM: lastName || '',
    FIREBASE_UID: uid || '',
    SOURCE: 'writedin',
    MARKETING_CONSENT: marketingOptIn,
    LAST_SYNC: new Date().toISOString(),
  };

  const contactData = {
    email: normalizedEmail,
    attributes,
    updateEnabled: true,
  };

  // Ajouter aux listes Brevo si configuré
  if (marketingOptIn && env.mail.brevoListIds && env.mail.brevoListIds.length > 0) {
    contactData.listIds = env.mail.brevoListIds;
  }

  try {
    const response = await client.contacts.createContact(contactData);
    
    return {
      email: normalizedEmail,
      contactId: response.id || null,
      action: 'created',
      marketingOptIn,
    };
  } catch (error) {
    // Si le contact existe déjà, on le met à jour
    if (error.message?.includes('duplicate') || error.message?.includes('already exists')) {
      try {
        const updateData = {
          attributes,
        };

        if (marketingOptIn && env.mail.brevoListIds && env.mail.brevoListIds.length > 0) {
          updateData.listIds = env.mail.brevoListIds;
        } else if (!marketingOptIn && env.mail.brevoListIds && env.mail.brevoListIds.length > 0) {
          updateData.unlinkListIds = env.mail.brevoListIds;
        }

        await client.contacts.updateContact(normalizedEmail, updateData);

        return {
          email: normalizedEmail,
          contactId: null,
          action: 'updated',
          marketingOptIn,
        };
      } catch (updateError) {
        throw new Error(updateError.message || 'Impossible de mettre à jour le contact Brevo.');
      }
    }

    throw new Error(error.message || 'Impossible de créer le contact Brevo.');
  }
};

/**
 * Supprime ou désabonne un contact de Brevo
 * @param {string} email
 * @returns {Promise<Object>}
 */
export const unsubscribeBrevoContact = async (email) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    throw new Error('Email invalide.');
  }

  const client = getBrevoClient();

  try {
    const updateData = {
      attributes: {
        MARKETING_CONSENT: false,
        UNSUBSCRIBED_AT: new Date().toISOString(),
      },
    };

    // Retirer de toutes les listes marketing
    if (env.mail.brevoListIds && env.mail.brevoListIds.length > 0) {
      updateData.unlinkListIds = env.mail.brevoListIds;
    }

    await client.contacts.updateContact(normalizedEmail, updateData);

    return {
      email: normalizedEmail,
      action: 'unsubscribed',
    };
  } catch (error) {
    throw new Error(error.message || 'Impossible de désinscrire le contact Brevo.');
  }
};

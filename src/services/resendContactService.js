import { Resend } from 'resend';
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

const getResend = () => {
  if (!env.mail.resendApiKey) {
    throw new Error('RESEND_API_KEY est manquant.');
  }

  if (!env.mail.audienceId) {
    throw new Error('RESEND_AUDIENCE_ID est manquant.');
  }

  return new Resend(env.mail.resendApiKey);
};

const hasAlreadyExistsError = (error) => {
  const message = String(error?.message || '').toLowerCase();
  return message.includes('already') || message.includes('exist');
};

export const syncResendContact = async ({ email, displayName, uid, marketingOptIn = false }) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    throw new Error('Email utilisateur invalide.');
  }

  const resend = getResend();
  const { firstName, lastName } = splitDisplayName(displayName);
  const properties = {
    firebase_uid: uid || null,
    source: 'writedin',
    marketing_consent: marketingOptIn ? 'true' : 'false',
  };

  const contact = {
    email: normalizedEmail,
    unsubscribed: !marketingOptIn,
    firstName: firstName || undefined,
    lastName: lastName || undefined,
    properties,
  };

  if (!marketingOptIn) {
    const updated = await resend.contacts.update({
      email: normalizedEmail,
      audienceId: env.mail.audienceId || undefined,
      unsubscribed: true,
      firstName: firstName || null,
      lastName: lastName || null,
      properties,
    });

    if (updated.error && !String(updated.error.message || '').toLowerCase().includes('not found')) {
      throw new Error(updated.error.message || 'Impossible de desinscrire le contact Resend.');
    }

    return {
      email: normalizedEmail,
      contactId: updated.data?.id || null,
      action: updated.error ? 'skipped' : 'unsubscribed',
    };
  }

  const createPayload = {
    ...contact,
    audienceId: env.mail.audienceId,
    ...(env.mail.segmentId ? { segments: [{ id: env.mail.segmentId }] } : {}),
  };

  const created = await resend.contacts.create(createPayload);

  if (!created.error) {
    return {
      email: normalizedEmail,
      contactId: created.data?.id || null,
      action: 'created',
    };
  }

  if (!hasAlreadyExistsError(created.error)) {
    throw new Error(created.error.message || 'Impossible de creer le contact Resend.');
  }

  const updated = await resend.contacts.update({
    email: normalizedEmail,
    audienceId: env.mail.audienceId || undefined,
    unsubscribed: false,
    firstName: firstName || null,
    lastName: lastName || null,
    properties,
  });

  if (updated.error) {
    throw new Error(updated.error.message || 'Impossible de mettre a jour le contact Resend.');
  }

  return {
    email: normalizedEmail,
    contactId: updated.data?.id || null,
    action: 'updated',
  };
};

const DEFAULT_OPTIONS = {
  useEmojis: true,
  maxEmojis: 5,
  lineCount: 5,
  allowLongPost: false,
  useHashtags: true,
};

const toBoolean = (value, fallback) => {
  if (typeof value === 'boolean') return value;
  return fallback;
};

const toInteger = (value, fallback, min, max) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
};

export const normalizeGenerationOptions = (options = {}) => {
  const normalized = {
    useEmojis: toBoolean(options.useEmojis, DEFAULT_OPTIONS.useEmojis),
    maxEmojis: toInteger(options.maxEmojis, DEFAULT_OPTIONS.maxEmojis, 0, 10),
    lineCount: toInteger(options.lineCount, DEFAULT_OPTIONS.lineCount, 1, 30),
    allowLongPost: toBoolean(options.allowLongPost, DEFAULT_OPTIONS.allowLongPost),
    useHashtags: toBoolean(options.useHashtags, DEFAULT_OPTIONS.useHashtags),
  };

  if (!normalized.useEmojis) {
    normalized.maxEmojis = 0;
  }

  if (!normalized.allowLongPost) {
    normalized.lineCount = Math.min(normalized.lineCount, 10);
  }

  return normalized;
};

export const validateInputText = (text) => {
  if (typeof text !== 'string') {
    return { valid: false, error: 'Le champ text doit être une chaîne de caractères.' };
  }

  const cleanText = text.trim();

  if (!cleanText) {
    return { valid: false, error: 'Le texte est requis.' };
  }

  if (cleanText.length > 5000) {
    return { valid: false, error: 'Le texte est trop long. Limite: 5000 caractères.' };
  }

  return { valid: true, text: cleanText };
};

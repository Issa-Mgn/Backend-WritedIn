import dotenv from 'dotenv';

dotenv.config();

const toNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

export const env = {
  port: toNumber(process.env.PORT, 5000),
  nodeEnv: process.env.NODE_ENV || 'development',
  appName: process.env.APP_NAME || 'WritedIn',
  adminEmailToken: process.env.ADMIN_EMAIL_TOKEN || '',
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://localhost:5174')
    .split(',')
    .map(origin => origin.trim())
    .filter(Boolean),
  mail: {
    resendApiKey: process.env.RESEND_API_KEY || '',
    from: process.env.RESEND_FROM_EMAIL || '',
    replyTo: process.env.RESEND_REPLY_TO || '',
    batchSize: toNumber(process.env.RESEND_BATCH_SIZE, 5),
    audienceId: process.env.RESEND_AUDIENCE_ID || '',
    segmentId: process.env.RESEND_SEGMENT_ID || '',
  },
  ai: {
    timeoutMs: toNumber(process.env.AI_TIMEOUT_MS, 12000),
    maxOutputTokens: toNumber(process.env.AI_MAX_OUTPUT_TOKENS, 900),
    providers: {
      groq: {
        apiKey: process.env.GROQ_API_KEY || '',
        model: process.env.GROQ_MODEL || 'llama-3.1-8b-instant',
        endpoint: process.env.GROQ_ENDPOINT || 'https://api.groq.com/openai/v1/chat/completions',
      },
      mistral: {
        apiKey: process.env.MISTRAL_API_KEY || '',
        model: process.env.MISTRAL_MODEL || 'mistral-small-latest',
        endpoint: process.env.MISTRAL_ENDPOINT || 'https://api.mistral.ai/v1/chat/completions',
      },
      openrouter: {
        apiKey: process.env.OPENROUTER_API_KEY || '',
        model: process.env.OPENROUTER_MODEL || 'openai/gpt-4o-mini',
        endpoint: process.env.OPENROUTER_ENDPOINT || 'https://openrouter.ai/api/v1/chat/completions',
        siteUrl: process.env.OPENROUTER_SITE_URL || process.env.CLIENT_ORIGIN?.split(',')[0] || '',
      },
    },
  },
  rateLimit: {
    windowMs: toNumber(process.env.RATE_LIMIT_WINDOW_MS, 60000),
    maxRequests: toNumber(process.env.RATE_LIMIT_MAX_REQUESTS, 20),
  },
};

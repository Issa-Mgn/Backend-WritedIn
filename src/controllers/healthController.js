import { env } from '../config/env.js';
import { getAiStatus } from '../services/postGenerationService.js';

export const getRoot = (req, res) => {
  res.json({
    ok: true,
    message: 'WritedIn API est opérationnel.',
    health: '/api/health',
    generate: '/generate',
    apiGenerate: '/api/generate',
  });
};

export const getHealth = (req, res) => {
  res.json({
    ok: true,
    service: 'writedin-server',
    ai: getAiStatus(),
    allowedOrigins: env.clientOrigins,
    rateLimit: env.rateLimit,
  });
};

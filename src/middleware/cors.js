import cors from 'cors';
import { env } from '../config/env.js';

const devLanOriginPattern = /^http:\/\/(localhost|127\.0\.0\.1|10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}):517\d$/;

export const corsMiddleware = cors({
  origin(origin, callback) {
    if (
      !origin ||
      env.clientOrigins.includes(origin) ||
      (env.nodeEnv !== 'production' && devLanOriginPattern.test(origin))
    ) {
      callback(null, true);
      return;
    }

    callback(new Error(`Origin non autorisée par CORS: ${origin}`));
  },
});

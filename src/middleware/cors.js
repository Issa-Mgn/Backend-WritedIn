import cors from 'cors';
import { env } from '../config/env.js';

const corsOptions = {
  origin(origin, callback) {
    if (!origin || env.clientOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('CORS_NOT_ALLOWED'));
    }
  },
};

const internalCorsMiddleware = cors(corsOptions);

export const corsMiddleware = (req, res, next) => {
  internalCorsMiddleware(req, res, (err) => {
    if (err && err.message === 'CORS_NOT_ALLOWED') {
      return res.status(403).json({
        success: false,
        error: `Origin non autorisée par CORS: ${req.headers.origin}`,
      });
    }
    next(err);
  });
};

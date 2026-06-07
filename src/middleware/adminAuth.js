import { env } from '../config/env.js';

export const adminEmailAuthMiddleware = (req, res, next) => {
  if (!env.adminEmailToken) {
    res.status(500).json({
      success: false,
      error: 'ADMIN_EMAIL_TOKEN est manquant sur le serveur.',
    });
    return;
  }

  const token = req.headers['x-admin-email-token'];

  if (token !== env.adminEmailToken) {
    res.status(401).json({
      success: false,
      error: 'Acces admin refuse.',
    });
    return;
  }

  next();
};

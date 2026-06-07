import { getFirebaseAdmin } from '../config/firebaseAdmin.js';

export const firebaseAuthMiddleware = async (req, res, next) => {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    res.status(401).json({
      success: false,
      error: 'Token Firebase manquant.',
    });
    return;
  }

  try {
    const firebase = getFirebaseAdmin();
    req.authUser = await firebase.auth().verifyIdToken(token);
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      error: 'Token Firebase invalide.',
    });
  }
};

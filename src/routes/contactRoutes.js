import { Router } from 'express';
import { syncCurrentUserToBrevo } from '../controllers/contactController.js';

const router = Router();

// Route pour synchroniser l'utilisateur actuel avec Brevo
router.post('/brevo-sync', syncCurrentUserToBrevo);

// Garder l'ancienne route pour rétrocompatibilité (redirige vers Brevo)
router.post('/resend-sync', syncCurrentUserToBrevo);

export default router;

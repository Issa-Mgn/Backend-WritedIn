import { Router } from 'express';
import { syncCurrentUserToResend } from '../controllers/contactController.js';

const router = Router();

router.post('/resend-sync', syncCurrentUserToResend);

export default router;

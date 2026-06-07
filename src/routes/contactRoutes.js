import { Router } from 'express';
import { syncCurrentUserToResend } from '../controllers/contactController.js';

const router = Router();

router.post('/contacts/resend-sync', syncCurrentUserToResend);

export default router;

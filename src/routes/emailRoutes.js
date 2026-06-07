import { Router } from 'express';
import { broadcastEmail } from '../controllers/emailController.js';

const router = Router();

router.post('/emails/broadcast', broadcastEmail);

export default router;

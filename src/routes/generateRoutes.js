import { Router } from 'express';
import { generatePost } from '../controllers/generateController.js';

const router = Router();

router.post('/generate', generatePost);

export default router;

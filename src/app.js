import express from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { adminEmailAuthMiddleware } from './middleware/adminAuth.js';
import { firebaseAuthMiddleware } from './middleware/firebaseAuth.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { getRoot } from './controllers/healthController.js';
import contactRoutes from './routes/contactRoutes.js';
import emailRoutes from './routes/emailRoutes.js';
import generateRoutes from './routes/generateRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

app.get('/', getRoot);
app.use('/api', healthRoutes);
app.use('/api/contacts', rateLimitMiddleware, firebaseAuthMiddleware, contactRoutes);
app.use('/api/admin', rateLimitMiddleware, adminEmailAuthMiddleware, emailRoutes);
app.use('/api', rateLimitMiddleware, generateRoutes);
app.use('/', rateLimitMiddleware, generateRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

export default app;

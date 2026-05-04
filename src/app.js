import express from 'express';
import { corsMiddleware } from './middleware/cors.js';
import { rateLimitMiddleware } from './middleware/rateLimit.js';
import { getRoot } from './controllers/healthController.js';
import generateRoutes from './routes/generateRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

const app = express();

app.use(corsMiddleware);
app.use(express.json({ limit: '1mb' }));

app.get('/', getRoot);
app.use('/api', healthRoutes);
app.use('/api', rateLimitMiddleware, generateRoutes);
app.use('/', rateLimitMiddleware, generateRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route introuvable.' });
});

export default app;

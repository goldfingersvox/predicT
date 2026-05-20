import type { FastifyInstance } from 'fastify';
import { getAlerts } from '../services/alerts.js';

export async function alertRoutes(app: FastifyInstance) {
  app.get('/alerts', async () => getAlerts());
}

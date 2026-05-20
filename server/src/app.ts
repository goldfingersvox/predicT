import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import rateLimit from '@fastify/rate-limit';
import websocket from '@fastify/websocket';
import { geoRoutes } from './routes/geo.js';
import { realtimeRoutes } from './routes/realtime.js';
import { arrivalRoutes } from './routes/arrivals.js';
import { alertRoutes } from './routes/alerts.js';

export async function buildApp() {
  const app = Fastify({ logger: true });
  await app.register(helmet);
  await app.register(cors, { origin: true });
  await app.register(rateLimit, { max: 100, timeWindow: '1 minute' });
  await app.register(websocket);
  await app.register(geoRoutes);
  await app.register(realtimeRoutes);
  await app.register(arrivalRoutes);
  await app.register(alertRoutes);
  return app;
}

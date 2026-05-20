import type { FastifyInstance } from 'fastify';
import { getArrivals } from '../services/arrivals.js';

type ArrivalQuery = {
  line?: string;
  stop?: string;
  trip?: string;
};

export async function arrivalRoutes(app: FastifyInstance) {
  app.get<{ Querystring: ArrivalQuery }>('/arrivals', async (req) => {
    const { line, stop, trip } = req.query;
    return getArrivals({ line, stop, trip });
  });
}

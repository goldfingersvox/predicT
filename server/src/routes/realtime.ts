import type { FastifyInstance } from 'fastify';
import { subscribe, getSnapshot } from '../services/realtime.js';

export async function realtimeRoutes(app: FastifyInstance) {
  app.get<{ Params: { channel: string } }>(
    '/ws/:channel',
    { websocket: true },
    (socket, req) => {
      const { channel } = req.params;

      const snapshot = getSnapshot(channel);
      if (snapshot) {
        socket.send(JSON.stringify(snapshot));
      }

      const unsubscribe = subscribe(channel, (msg) => {
        socket.send(JSON.stringify(msg));
      });

      socket.on('close', unsubscribe);
    }
  );
}

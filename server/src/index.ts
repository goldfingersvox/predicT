import 'dotenv/config';
import { buildApp } from './app.js';
import { startVehicleFeed, stopVehicleFeed } from './services/vehicleFeed.js';
import { startPredictionFeed, stopPredictionFeed } from './services/predictionFeed.js';

const port = Number(process.env.PORT ?? 3000);
const host = process.env.HOST ?? '0.0.0.0';

const app = await buildApp();

try {
  await app.listen({ port, host });
  startVehicleFeed();
  await startPredictionFeed();
} catch (err) {
  app.log.error(err);
  process.exit(1);
}

const shutdown = async () => {
  stopVehicleFeed();
  stopPredictionFeed();
  await app.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

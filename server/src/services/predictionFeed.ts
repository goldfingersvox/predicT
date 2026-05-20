import { sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { predictions } from '../db/schema.js';
import { MbtaClient, type Prediction, type PredictionEvent } from '../adapters/mbta.js';
import { BRANCH_LINES } from '@tashboard/shared';

let stop: (() => void) | null = null;
let queue: Promise<void> = Promise.resolve();
let platformToStation = new Map<string, string>();

function resolveStation(stopId: string): string {
  return platformToStation.get(stopId) ?? stopId;
}

async function upsertPrediction(prediction: Prediction) {
  try {
    await db
      .insert(predictions)
      .values({
        tripId: prediction.tripId,
        stopId: resolveStation(prediction.stopId),
        routeId: prediction.routeId,
        directionId: prediction.directionId,
        predictedArrival: prediction.arrivalTime,
      })
      .onConflictDoUpdate({
        target: [predictions.tripId, predictions.stopId],
        set: {
          predictedArrival: prediction.arrivalTime,
          updatedAt: sql`now()`,
        },
      });
  } catch (err) {
    console.error(`prediction upsert skipped for ${prediction.tripId}/${prediction.stopId}`, err);
  }
}

async function applyEvent(event: PredictionEvent) {
  switch (event.event) {
    case 'reset':
      for (const prediction of event.data) {
        await upsertPrediction(prediction);
      }
      break;
    case 'add':
    case 'update':
      await upsertPrediction(event.data);
      break;
    case 'remove':
      break;
  }
}

export async function startPredictionFeed() {
  const mbta = new MbtaClient();
  platformToStation = await mbta.getPlatformStationMap([...BRANCH_LINES]);
  stop = mbta.streamPredictions([...BRANCH_LINES], (event) => {
    queue = queue.then(() => applyEvent(event));
  });
}

export function stopPredictionFeed() {
  if (stop) {
    stop();
  }
  stop = null;
}

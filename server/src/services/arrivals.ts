import { and, eq, gt, isNotNull, like, sql } from 'drizzle-orm';
import { db } from '../db/index.js';
import { predictions, lines, stops } from '../db/schema.js';

type ArrivalFilter = {
  line?: string;
  stop?: string;
  trip?: string;
};

export async function getArrivals(filter: ArrivalFilter) {
  const conditions = [
    isNotNull(predictions.predictedArrival),
    gt(predictions.predictedArrival, sql`now()`),
  ];
  if (filter.line) {
    conditions.push(like(predictions.routeId, `${filter.line}%`));
  }
  if (filter.stop) {
    conditions.push(eq(predictions.stopId, filter.stop));
  }
  if (filter.trip) {
    conditions.push(eq(predictions.tripId, filter.trip));
  }

  const rows = await db
    .select({
      tripId: predictions.tripId,
      stopId: predictions.stopId,
      stopName: stops.name,
      routeId: predictions.routeId,
      lineName: lines.name,
      color: lines.color,
      directionId: predictions.directionId,
      directionDestinations: lines.directionDestinations,
      predictedArrival: predictions.predictedArrival,
    })
    .from(predictions)
    .innerJoin(lines, eq(lines.id, predictions.routeId))
    .leftJoin(stops, eq(stops.id, predictions.stopId))
    .where(and(...conditions))
    .orderBy(predictions.predictedArrival)
    .limit(200);

  return rows.map((row) => ({
    tripId: row.tripId,
    stopId: row.stopId,
    stopName: row.stopName,
    routeId: row.routeId,
    lineName: row.lineName,
    color: row.color,
    directionId: row.directionId,
    headsign: row.directionDestinations[row.directionId] ?? null,
    predictedArrival: row.predictedArrival,
  }));
}

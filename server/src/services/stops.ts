import { eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.js';
import { stops, stopLines } from '../db/schema.js';
import { StopRow } from '@tashboard/shared';

export async function getStops() {
  const rows = await db
    .select({
      id: stops.id,
      name: stops.name,
      latitude: stops.latitude,
      longitude: stops.longitude,
      lines: sql<string[]>`array_agg(${stopLines.line})`,
    })
    .from(stops)
    .innerJoin(stopLines, eq(stopLines.stopId, stops.id))
    .groupBy(stops.id, stops.name, stops.latitude, stops.longitude);

  return z.array(StopRow).parse(rows);
}

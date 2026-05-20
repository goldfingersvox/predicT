import 'dotenv/config';
import { db, pool } from './index.js';
import { stops, stopLines } from './schema.js';
import { MbtaClient } from '../adapters/mbta.js';
import { BRANCH_LINES, type BranchLine, type Stop } from '@tashboard/shared';

async function seedStops() {
  const mbta = new MbtaClient();

  const stopsById = new Map<string, Stop>();
  const lineMemberships: Array<{ stopId: string; line: BranchLine }> = [];

  for (const line of BRANCH_LINES) {
    const fetched = await mbta.getStopsForRoute(line);
    console.log(`fetched ${fetched.length} stops for ${line}`);
    for (const stop of fetched) {
      stopsById.set(stop.id, stop);
      lineMemberships.push({ stopId: stop.id, line });
    }
  }

  const stopRows = [...stopsById.values()]
    .filter((stop) => stop.latitude != null && stop.longitude != null)
    .map((stop) => ({
      id: stop.id,
      name: stop.name,
      latitude: stop.latitude as number,
      longitude: stop.longitude as number,
    }));

  const insertedStops = await db
    .insert(stops)
    .values(stopRows)
    .onConflictDoNothing()
    .returning({ id: stops.id });

  const lineRows = lineMemberships.filter((membership) => stopsById.has(membership.stopId));
  const insertedLines = await db
    .insert(stopLines)
    .values(lineRows)
    .onConflictDoNothing()
    .returning({ stopId: stopLines.stopId });

  console.log(`inserted ${insertedStops.length} stops, ${insertedLines.length} stop_lines`);
  await pool.end();
}

seedStops().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});

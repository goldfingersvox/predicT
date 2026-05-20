import 'dotenv/config';
import { db, pool } from './index.js';
import { lines, lineShapes } from './schema.js';
import { MbtaClient } from '../adapters/mbta.js';
import { BRANCH_LINES } from '@tashboard/shared';

async function seedLines() {
  const mbta = new MbtaClient();

  const routes = await mbta.getRoutes([...BRANCH_LINES]);
  console.log(`fetched ${routes.length} routes`);

  const lineRows = routes.map((route) => ({
    id: route.id,
    name: route.name,
    color: route.color,
    textColor: route.textColor,
    directionDestinations: route.directionDestinations,
  }));
  const insertedLines = await db
    .insert(lines)
    .values(lineRows)
    .onConflictDoNothing()
    .returning({ id: lines.id });
  console.log(`inserted ${insertedLines.length} lines`);

  let shapesInserted = 0;
  for (const branch of BRANCH_LINES) {
    const shapes = await mbta.getShapesForRoute(branch);
    console.log(`fetched ${shapes.length} shapes for ${branch}`);

    const shapeRows = shapes.map((shape) => ({
      id: shape.id,
      line: branch,
      coordinates: shape.points.map(
        (point) => [point.longitude, point.latitude] as [number, number]
      ),
    }));
    if (shapeRows.length > 0) {
      const inserted = await db
        .insert(lineShapes)
        .values(shapeRows)
        .onConflictDoNothing()
        .returning({ id: lineShapes.id });
      shapesInserted += inserted.length;
    }
  }
  console.log(`inserted ${shapesInserted} shapes`);

  await pool.end();
}

seedLines().catch(async (err) => {
  console.error(err);
  await pool.end();
  process.exit(1);
});

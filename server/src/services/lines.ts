import { eq } from 'drizzle-orm';
import { db } from '../db/index.js';
import { lineShapes, lines } from '../db/schema.js';

export async function getLineShapes() {
  return db
    .select({
      id: lineShapes.id,
      line: lineShapes.line,
      coordinates: lineShapes.coordinates,
      color: lines.color,
    })
    .from(lineShapes)
    .innerJoin(lines, eq(lines.id, lineShapes.line));
}

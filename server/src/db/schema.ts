import {
  pgTable,
  text,
  uuid,
  integer,
  doublePrecision,
  timestamp,
  jsonb,
  primaryKey,
  unique,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const stops = pgTable('stops', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  latitude: doublePrecision('latitude').notNull(),
  longitude: doublePrecision('longitude').notNull(),
});

export const lines = pgTable('lines', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  color: text('color').notNull(),
  textColor: text('text_color').notNull(),
  directionDestinations: text('direction_destinations').array().notNull(),
});

export const stopLines = pgTable(
  'stop_lines',
  {
    stopId: text('stop_id')
      .notNull()
      .references(() => stops.id),
    line: text('line').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.stopId, table.line] }),
    check(
      'stop_lines_line_check',
      sql`${table.line} in ('Red', 'Blue', 'Green-B', 'Green-C', 'Green-D', 'Green-E', 'Orange')`
    ),
  ]
);

export const lineShapes = pgTable(
  'line_shapes',
  {
    id: text('id').primaryKey(),
    line: text('line').notNull(),
    coordinates: jsonb('coordinates').$type<[number, number][]>().notNull(),
  },
  (table) => [
    check(
      'line_shapes_line_check',
      sql`${table.line} in ('Red', 'Blue', 'Green-B', 'Green-C', 'Green-D', 'Green-E', 'Orange')`
    ),
  ]
);

export const predictions = pgTable(
  'predictions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    tripId: text('trip_id').notNull(),
    stopId: text('stop_id').notNull(),
    routeId: text('route_id')
      .notNull()
      .references(() => lines.id),
    directionId: integer('direction_id').notNull(),
    predictedArrival: timestamp('predicted_arrival', { withTimezone: true, mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'string' }).notNull().defaultNow(),
  },
  (table) => [unique('predictions_trip_id_stop_id_key').on(table.tripId, table.stopId)]
);

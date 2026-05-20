import { z } from 'zod';

export const LINES = ['Red', 'Blue', 'Green', 'Orange'] as const;
export type Line = (typeof LINES)[number];

export const BRANCH_LINES = ['Red', 'Blue', 'Green-B', 'Green-C', 'Green-D', 'Green-E', 'Orange'] as const;
export type BranchLine = (typeof BRANCH_LINES)[number];

export type LineShape = {
  id: string;
  line: string;
  color: string;
  coordinates: [number, number][];
};

const ShapeFeature = z.object({
  type: z.literal('Feature'),
  geometry: z.object({
    type: z.literal('LineString'),
    coordinates: z.array(z.tuple([z.number(), z.number()])),
  }),
  properties: z.object({
    id: z.string(),
    line: z.string(),
    color: z.string(),
  }),
});

export const ShapesGeoJSON = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(ShapeFeature),
});

export type ShapesGeoJSON = z.infer<typeof ShapesGeoJSON>;

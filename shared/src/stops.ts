import { z } from 'zod';

export const StopRow = z.object({
  id: z.string(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  lines: z.array(z.string()),
});

export type Stop = {
  id: string;
  name: string;
  latitude: number | null;
  longitude: number | null;
};

export type StopRowType = z.infer<typeof StopRow>;

const StopFeature = z.object({
  type: z.literal('Feature'),
  geometry: z.object({
    type: z.literal('Point'),
    coordinates: z.tuple([z.number(), z.number()]),
  }),
  properties: z.object({
    id: z.string(),
    name: z.string(),
    lines: z.array(z.string()),
  }),
});

export const StopsGeoJSON = z.object({
  type: z.literal('FeatureCollection'),
  features: z.array(StopFeature),
});

export type StopsGeoJSON = z.infer<typeof StopsGeoJSON>;

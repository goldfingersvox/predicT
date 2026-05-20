import type { FastifyInstance } from 'fastify';
import { getStops } from '../services/stops.js';
import { getLineShapes } from '../services/lines.js';
import type { StopRowType, LineShape } from '@tashboard/shared';

function stopsToGeoJson(stops: StopRowType[]) {
  return {
    type: 'FeatureCollection',
    features: stops.map((stop => ({
      type: 'Feature',
      geometry: {
      type: 'Point',
      coordinates: [stop.longitude, stop.latitude]
    },
    properties: {
      id: stop.id,
      name: stop.name,
      lines: stop.lines
    }
    })))
  }
}

function shapesToGeoJson(shapes: LineShape[]) {
  return {
    type: 'FeatureCollection',
    features: shapes.map((shape => ({
      type: 'Feature',
      geometry: {
      type: 'LineString',
      coordinates: shape.coordinates,
    },
    properties: {
      id: shape.id,
      line: shape.line,
      color: `#${shape.color}`,
    }
    })))
  }
}


export async function geoRoutes(app: FastifyInstance) {
  app.get('/geo-stops', async () => {
    const stops = await getStops();
    return stopsToGeoJson(stops);
  });

  app.get('/geo-lines', async () => {
    const shapes = await getLineShapes();
    return shapesToGeoJson(shapes);
  });
}


import type { Stop, Route, Vehicle, VehicleEvent } from '@tashboard/shared';

const MBTA_BASE = 'https://api-v3.mbta.com';

export type Shape = {
  id: string;
  points: Array<{ latitude: number; longitude: number }>;
};

export type Prediction = {
  id: string;
  tripId: string;
  stopId: string;
  routeId: string;
  directionId: number;
  arrivalTime: string | null;
  status: string | null;
  scheduleRelationship: string | null;
};

export type PredictionEvent =
  | { event: 'reset'; data: Prediction[] }
  | { event: 'add'; data: Prediction }
  | { event: 'update'; data: Prediction }
  | { event: 'remove'; data: { id: string } };

export type Alert = {
  id: string;
  header: string;
  effect: string;
  severity: number;
  updatedAt: string;
  routes: string[];
};

type RawStop = {
  id: string;
  attributes: {
    name: string;
    latitude: number | null;
    longitude: number | null;
  };
};

type RawShape = {
  id: string;
  attributes: { polyline: string };
};

type RawStationWithChildren = {
  id: string;
  relationships?: {
    child_stops?: { data: Array<{ id: string }> };
  };
};

type RawRoute = {
  id: string;
  attributes: {
    long_name: string;
    color: string;
    text_color: string;
    direction_destinations: string[];
  };
};

type RawVehicle = {
  id: string;
  attributes: {
    latitude: number;
    longitude: number;
    bearing: number | null;
    current_status: string;
  };
  relationships?: {
    route?: { data: { id: string } | null };
    trip?: { data: { id: string } | null };
  };
};

type RawPrediction = {
  id: string;
  attributes: {
    arrival_time: string | null;
    direction_id: number;
    status: string | null;
    schedule_relationship: string | null;
  };
  relationships?: {
    route?: { data: { id: string } | null };
    stop?: { data: { id: string } | null };
    trip?: { data: { id: string } | null };
  };
};

type RawAlert = {
  id: string;
  attributes: {
    header: string | null;
    effect: string;
    severity: number;
    updated_at: string;
    informed_entity?: Array<{ route?: string | null }>;
  };
};

export class MbtaClient {
  constructor(
    private readonly baseUrl: string = MBTA_BASE,
    private readonly apiKey: string | undefined = process.env.MBTA_API_KEY
  ) {}

  async getStopsForRoute(routeId: string): Promise<Stop[]> {
    const rawStops = await this.get<{ data: RawStop[] }>(
      `/stops?filter[route]=${encodeURIComponent(routeId)}`
    );
    return rawStops.data.map(toStop);
  }

  async getPlatformStationMap(routeIds: string[]): Promise<Map<string, string>> {
    const rawStations = await this.get<{ data: RawStationWithChildren[] }>(
      `/stops?filter[route]=${encodeURIComponent(routeIds.join(','))}&include=child_stops`
    );
    const stationMap = new Map<string, string>();
    for (const station of rawStations.data) {
      stationMap.set(station.id, station.id);
      const childStops = station.relationships?.child_stops?.data ?? [];
      for (const childStop of childStops) {
        stationMap.set(childStop.id, station.id);
      }
    }
    return stationMap;
  }

  async getRoutes(routeIds: string[]): Promise<Route[]> {
    const rawRoutes = await this.get<{ data: RawRoute[] }>(
      `/routes?filter[id]=${encodeURIComponent(routeIds.join(','))}`
    );
    return rawRoutes.data.map((route) => ({
      id: route.id,
      name: route.attributes.long_name,
      color: route.attributes.color,
      textColor: route.attributes.text_color,
      directionDestinations: route.attributes.direction_destinations,
    }));
  }

  async getShapesForRoute(routeId: string): Promise<Shape[]> {
    const rawShapes = await this.get<{ data: RawShape[] }>(
      `/shapes?filter[route]=${encodeURIComponent(routeId)}`
    );
    return rawShapes.data
      .filter((shape) => shape.id.startsWith('canonical-'))
      .map((shape) => ({ id: shape.id, points: decodePolyline(shape.attributes.polyline) }));
  }

  async getAlerts(routeIds: string[]): Promise<Alert[]> {
    const rawAlerts = await this.get<{ data: RawAlert[] }>(
      `/alerts?filter[route]=${encodeURIComponent(routeIds.join(','))}`
    );
    return rawAlerts.data.map((alert) => {
      const routes = (alert.attributes.informed_entity ?? [])
        .map((entity) => entity.route)
        .filter((route): route is string => Boolean(route));
      return {
        id: alert.id,
        header: alert.attributes.header ?? '',
        effect: alert.attributes.effect,
        severity: alert.attributes.severity,
        updatedAt: alert.attributes.updated_at,
        routes: [...new Set(routes)],
      };
    });
  }

  streamVehicles(routeIds: string[], onEvent: (event: VehicleEvent) => void): () => void {
    const path = `/vehicles?filter[route]=${encodeURIComponent(routeIds.join(','))}`;
    return this.streamSSE(path, 'vehicle', parseVehicleFrame, onEvent);
  }

  streamPredictions(routeIds: string[], onEvent: (event: PredictionEvent) => void): () => void {
    const path = `/predictions?filter[route]=${encodeURIComponent(routeIds.join(','))}`;
    return this.streamSSE(path, 'prediction', parsePredictionFrame, onEvent);
  }

  private streamSSE<T>(
    path: string,
    label: string,
    parseFrame: (frame: string) => T | null,
    onEvent: (event: T) => void
  ): () => void {
    const controller = new AbortController();

    const streamLoop = async () => {
      while (!controller.signal.aborted) {
        try {
          await this.consumeSSE(path, controller.signal, parseFrame, onEvent);
        } catch (err) {
          if (controller.signal.aborted) return;
          console.error(`mbta ${label} stream dropped, reconnecting`, err);
        }
        if (controller.signal.aborted) return;
        await delay(3000);
      }
    };
    streamLoop();

    return () => controller.abort();
  }

  private async consumeSSE<T>(
    path: string,
    signal: AbortSignal,
    parseFrame: (frame: string) => T | null,
    onEvent: (event: T) => void
  ) {
    const headers: Record<string, string> = { Accept: 'text/event-stream' };
    if (this.apiKey) {
      headers['x-api-key'] = this.apiKey;
    }

    const res = await fetch(`${this.baseUrl}${path}`, { headers, signal });
    if (!res.ok || !res.body) {
      throw new Error(`MBTA ${path} ${res.status} ${res.statusText}`);
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      buffer += decoder.decode(value, { stream: true });

      let seperator: number;
      while ((seperator = buffer.indexOf('\n\n')) !== -1) {
        const frame = buffer.slice(0, seperator);
        buffer = buffer.slice(seperator + 2);
        const event = parseFrame(frame);
        if (event) {
          onEvent(event);
        }
      }
    }
  }

  private async get<T>(path: string): Promise<T> {
    const headers: Record<string, string> = {};
    if (this.apiKey) {
      headers['x-api-key'] = this.apiKey;
    }
    const res = await fetch(`${this.baseUrl}${path}`, { headers });
    if (!res.ok) {
      throw new Error(`MBTA ${path} ${res.status} ${res.statusText}`);
    }
    return res.json() as Promise<T>;
  }
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseSSEFrame(frame: string): { event: string; payload: unknown } | null {
  let eventName = '';
  const dataLines: string[] = [];
  for (const line of frame.split('\n')) {
    if (line.startsWith('event:')) {
      eventName = line.slice(6).trim();
    } else if (line.startsWith('data:')) {
      dataLines.push(line.slice(5).trim());
    }
  }
  if (!eventName || dataLines.length === 0) return null;

  return { event: eventName, payload: JSON.parse(dataLines.join('\n')) };
}

function toVehicle(rawVehicle: RawVehicle): Vehicle {
  return {
    id: rawVehicle.id,
    latitude: rawVehicle.attributes.latitude,
    longitude: rawVehicle.attributes.longitude,
    bearing: rawVehicle.attributes.bearing ?? null,
    status: rawVehicle.attributes.current_status,
    route: rawVehicle.relationships?.route?.data?.id ?? '',
    tripId: rawVehicle.relationships?.trip?.data?.id ?? '',
  };
}

function parseVehicleFrame(frame: string): VehicleEvent | null {
  const parsed = parseSSEFrame(frame);
  if (!parsed) return null;

  switch (parsed.event) {
    case 'reset':
      return { event: 'reset', data: (parsed.payload as RawVehicle[]).map(toVehicle) };
    case 'add':
      return { event: 'add', data: toVehicle(parsed.payload as RawVehicle) };
    case 'update':
      return { event: 'update', data: toVehicle(parsed.payload as RawVehicle) };
    case 'remove':
      return { event: 'remove', data: { id: (parsed.payload as { id: string }).id } };
    default:
      return null;
  }
}

function toPrediction(rawPrediction: RawPrediction): Prediction {
  return {
    id: rawPrediction.id,
    tripId: rawPrediction.relationships?.trip?.data?.id ?? '',
    stopId: rawPrediction.relationships?.stop?.data?.id ?? '',
    routeId: rawPrediction.relationships?.route?.data?.id ?? '',
    directionId: rawPrediction.attributes.direction_id,
    arrivalTime: rawPrediction.attributes.arrival_time,
    status: rawPrediction.attributes.status,
    scheduleRelationship: rawPrediction.attributes.schedule_relationship,
  };
}

function parsePredictionFrame(frame: string): PredictionEvent | null {
  const parsed = parseSSEFrame(frame);
  if (!parsed) return null;

  switch (parsed.event) {
    case 'reset':
      return { event: 'reset', data: (parsed.payload as RawPrediction[]).map(toPrediction) };
    case 'add':
      return { event: 'add', data: toPrediction(parsed.payload as RawPrediction) };
    case 'update':
      return { event: 'update', data: toPrediction(parsed.payload as RawPrediction) };
    case 'remove':
      return { event: 'remove', data: { id: (parsed.payload as { id: string }).id } };
    default:
      return null;
  }
}

function toStop(rawStop: RawStop): Stop {
  return {
    id: rawStop.id,
    name: rawStop.attributes.name,
    latitude: rawStop.attributes.latitude,
    longitude: rawStop.attributes.longitude,
  };
}

function decodePolyline(encoded: string): Array<{ latitude: number; longitude: number }> {
  const points: Array<{ latitude: number; longitude: number }> = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < encoded.length) {
    let result = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lat += (result & 1) ? ~(result >> 1) : (result >> 1);

    result = 0;
    shift = 0;
    do {
      byte = encoded.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20);
    lng += (result & 1) ? ~(result >> 1) : (result >> 1);

    points.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return points;
}

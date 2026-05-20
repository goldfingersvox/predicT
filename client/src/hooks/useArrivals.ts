import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export type Arrival = {
  tripId: string;
  stopId: string;
  stopName: string | null;
  routeId: string;
  lineName: string;
  color: string;
  directionId: number;
  headsign: string | null;
  predictedArrival: string;
};

type ArrivalFilter = {
  line?: string;
  stop?: string;
};

export function useArrivals(filter: ArrivalFilter) {
  const params = new URLSearchParams();
  if (filter.line) {
    params.set('line', filter.line);
  }
  if (filter.stop) {
    params.set('stop', filter.stop);
  }
  const query = params.toString();

  return useQuery({
    queryKey: ['arrivals', filter.line ?? null, filter.stop ?? null],
    queryFn: () => api<Arrival[]>(`/arrivals${query ? `?${query}` : ''}`),
    refetchInterval: 15000,
  });
}

export function useNextArrival(tripId: string | null) {
  return useQuery({
    queryKey: ['arrivals', 'trip', tripId],
    queryFn: () => api<Arrival[]>(`/arrivals?trip=${encodeURIComponent(tripId ?? '')}`),
    enabled: tripId !== null && tripId !== '',
    refetchInterval: 15000,
    select: (rows: Arrival[]): Arrival | null => rows[0] ?? null,
  });
}

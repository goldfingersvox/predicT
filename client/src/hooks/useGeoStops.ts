import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { StopsGeoJSON } from '@tashboard/shared';

export function useGeoStops() {
  return useQuery({
    queryKey: ['geo-stops'],
    queryFn: async () => StopsGeoJSON.parse(await api('/geo-stops')),
  });
}

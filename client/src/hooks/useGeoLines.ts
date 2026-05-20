import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';
import { ShapesGeoJSON } from '@tashboard/shared';

export function useGeoLines() {
  return useQuery({
    queryKey: ['geo-lines'],
    queryFn: async () => ShapesGeoJSON.parse(await api('/geo-lines')),
  });
}

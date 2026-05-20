import { useQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export type Alert = {
  id: string;
  header: string;
  effect: string;
  severity: number;
  updatedAt: string;
  routes: string[];
};

export function useAlerts() {
  return useQuery({
    queryKey: ['alerts'],
    queryFn: () => api<Alert[]>('/alerts'),
    refetchInterval: 30000,
  });
}

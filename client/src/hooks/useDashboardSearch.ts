import { useNavigate, useSearch } from '@tanstack/react-router';
import type { DashboardSearch } from '../router';

export function useDashboardSearch() {
  const search = useSearch({ from: '/' });
  const navigate = useNavigate({ from: '/' });

  const setSearch = (patch: Partial<DashboardSearch>) => {
    navigate({ to: '/', search: (prev) => ({ ...prev, ...patch }), replace: true });
  };

  return { search, setSearch };
}

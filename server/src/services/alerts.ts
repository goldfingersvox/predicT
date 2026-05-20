import { MbtaClient, type Alert } from '../adapters/mbta.js';
import { BRANCH_LINES } from '@tashboard/shared';

const CACHE_MS = 30_000;
const mbta = new MbtaClient();

let cache: { fetchedAt: number; alerts: Alert[] } | null = null;

export async function getAlerts(): Promise<Alert[]> {
  if (cache && Date.now() - cache.fetchedAt < CACHE_MS) {
    return cache.alerts;
  }
  const alerts = await mbta.getAlerts([...BRANCH_LINES]);
  cache = { fetchedAt: Date.now(), alerts };
  return alerts;
}

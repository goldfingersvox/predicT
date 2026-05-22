import { MbtaClient } from '../adapters/mbta.js';
import { publish, registerSnapshot } from './realtime.js';
import { BRANCH_LINES, type Vehicle, type VehicleEvent } from '@tashboard/shared';

const vehicles = new Map<string, Vehicle>();
let stop: (() => void) | null = null;

function vehicleReducer(event: VehicleEvent) {
  switch (event.event) {
    case 'reset':
      vehicles.clear();
      for (const vehicle of event.data) vehicles.set(vehicle.id, vehicle);
      break;
    case 'add':
    case 'update':
      vehicles.set(event.data.id, event.data);
      break;
    case 'remove':
      vehicles.delete(event.data.id);
      break;
  }
}

export function startVehicleFeed() {
  registerSnapshot('vehicles', () => ({
    event: 'reset',
    data: [...vehicles.values()],
  }));

  const mbta = new MbtaClient();
  stop = mbta.streamVehicles([...BRANCH_LINES], (event) => {
    vehicleReducer(event);
    publish('vehicles', event);
  });
}

export function stopVehicleFeed() {
  if (stop) {
    stop();
  }
  stop = null;
  vehicles.clear();
}

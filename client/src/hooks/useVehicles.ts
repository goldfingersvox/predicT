import { useEffect, useState } from 'react';
import type { Vehicle, VehicleEvent } from '@tashboard/shared';

const WS_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/^http/, 'ws');

export function useVehicles() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  useEffect(() => {
    const socket = new WebSocket(`${WS_BASE}/ws/vehicles`);
    const byId = new Map<string, Vehicle>();

    socket.addEventListener('message', (e) => {
      const event = JSON.parse(e.data) as VehicleEvent;
      switch (event.event) {
        case 'reset':
          byId.clear();
          for (const vehicle of event.data) {
            byId.set(vehicle.id, vehicle);
          }
          break;
        case 'add':
        case 'update':
          byId.set(event.data.id, event.data);
          break;
        case 'remove':
          byId.delete(event.data.id);
          break;
      }
      setVehicles([...byId.values()]);
    });

    return () => {
      socket.close();
    };
  }, []);

  return vehicles;
}

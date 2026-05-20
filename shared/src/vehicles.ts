export type Vehicle = {
  id: string;
  latitude: number;
  longitude: number;
  bearing: number | null;
  status: string;
  route: string;
  tripId: string;
};

export type VehicleEvent =
  | { event: 'reset'; data: Vehicle[] }
  | { event: 'add'; data: Vehicle }
  | { event: 'update'; data: Vehicle }
  | { event: 'remove'; data: { id: string } };

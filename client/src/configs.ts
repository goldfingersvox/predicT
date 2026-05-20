import {LngLatLike} from 'mapbox-gl'

interface TransportationSystem {
  name: string,
  center: LngLatLike,
  defaultZoom: number,
}

export const MBTAConfig: TransportationSystem = {
  name: 'T',
  center: [-71.0700, 42.3523],
  defaultZoom: 10.5,
}
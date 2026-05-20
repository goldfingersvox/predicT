import { useRef, useEffect, useState, useMemo } from 'react'
import { createPortal } from 'react-dom'
import { MBTAConfig } from '../configs';
import mapboxgl, { Map as MapBoxMap } from 'mapbox-gl'
import { useGeoStops } from '../hooks/useGeoStops';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useGeoLines } from '../hooks/useGeoLines';
import { useVehicles } from '../hooks/useVehicles';
import { useDashboardSearch } from '../hooks/useDashboardSearch';
import { TrainMarker } from './TrainMarker';
import { buildLineIndex } from '../lib/track';
import { TrainAnimator } from '../lib/trainAnimator';
import styles from './Map.module.css';

type MarkerEntry = { marker: mapboxgl.Marker; el: HTMLElement; animator: TrainAnimator };

function MapView() {
  const mapRef = useRef<MapBoxMap | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  const [mapReady, setMapReady] = useState(false);
  const [, bump] = useState(0);
  const { data: stopsGeoJson } = useGeoStops();
  const { data: linesGeoJson } = useGeoLines();
  const vehicles = useVehicles();
  const { search, setSearch } = useDashboardSearch();
  const lineIndex = useMemo(
    () => (linesGeoJson ? buildLineIndex(linesGeoJson) : null),
    [linesGeoJson]
  );

  const focusLine = search.focusLine && search.line ? search.line : null;

  const visibleVehicles = useMemo(
    () => (focusLine ? vehicles.filter((v) => v.route.startsWith(focusLine)) : vehicles),
    [vehicles, focusLine]
  );

  const visibleLines = useMemo(() => {
    if (!linesGeoJson || !focusLine) {
      return linesGeoJson;
    }
    return {
      ...linesGeoJson,
      features: linesGeoJson.features.filter((f) => f.properties.line.startsWith(focusLine)),
    };
  }, [linesGeoJson, focusLine]);

  const visibleStops = useMemo(() => {
    if (!stopsGeoJson || !focusLine) {
      return stopsGeoJson;
    }
    return {
      ...stopsGeoJson,
      features: stopsGeoJson.features.filter((f) =>
        f.properties.lines.some((id) => id.startsWith(focusLine))
      ),
    };
  }, [stopsGeoJson, focusLine]);

  const setSearchRef = useRef(setSearch);
  setSearchRef.current = setSearch;
  const vehiclesRef = useRef(vehicles);
  vehiclesRef.current = vehicles;

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

    const map = new mapboxgl.Map({
      container,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: MBTAConfig.center,
      zoom: MBTAConfig.defaultZoom,
    });
    mapRef.current = map;
    map.on('load', () => setMapReady(true));
    map.on('click', (event) => {
      const target = event.originalEvent.target;
      if (target instanceof Element && target.closest('.mapboxgl-marker')) {
        return;
      }
      setSearchRef.current({ trip: undefined });
    });

    return () => {
      markersRef.current.forEach(({ marker, animator }) => {
        animator.destroy();
        marker.remove();
      });
      markersRef.current.clear();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !visibleLines) return;

    const initLayers = () => {
      if (mapRef.current !== map) return;
      const linesSource = map.getSource('lines') as mapboxgl.GeoJSONSource | undefined;
      const stopsSource = map.getSource('stops') as mapboxgl.GeoJSONSource | undefined;
      if (linesSource) {
        linesSource.setData(visibleLines);
        if (stopsSource && visibleStops) {
          stopsSource.setData(visibleStops);
        }
        return;
      }
      map.addSource('lines', { type: 'geojson', data: visibleLines });
      map.addLayer({
        id: 'lines-shapes',
        type: 'line',
        source: 'lines',
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 5,
        },
      });
      map.addSource('stops', { type: 'geojson', data: visibleStops });
      map.addLayer({
        id: 'stops',
        type: 'circle',
        source: 'stops',
        paint: {
          'circle-radius': 3,
          'circle-color': '#fff',
          'circle-stroke-width': 2,
          'circle-stroke-color': '#000',
        },
      });
    };

    if (map.isStyleLoaded()) {
      initLayers();
    } else {
      map.once('load', initLayers);
      return () => { map.off('load', initLayers); };
    }
  }, [visibleStops, visibleLines, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const markers = markersRef.current;
    const present = new Set<string>();

    for (const vehicle of visibleVehicles) {
      present.add(vehicle.id);
      const point: [number, number] = [vehicle.longitude, vehicle.latitude];
      const routePolylines = lineIndex?.get(vehicle.route) ?? [];

      let entry = markers.get(vehicle.id);
      if (!entry) {
        const el = document.createElement('div');
        const marker = new mapboxgl.Marker({ element: el })
          .setLngLat(point)
          .addTo(map);
        entry = { marker, el, animator: new TrainAnimator(marker) };
        markers.set(vehicle.id, entry);
      }
      entry.animator.update(point, routePolylines);
    }

    for (const [id, entry] of markers) {
      if (!present.has(id)) {
        entry.animator.destroy();
        entry.marker.remove();
        markers.delete(id);
      }
    }

    bump((n) => n + 1);
  }, [visibleVehicles, mapReady, lineIndex]);

  useEffect(() => {
    const map = mapRef.current;
    const tripId = search.trip;
    if (!map || !tripId) {
      return;
    }
    const vehicle = vehiclesRef.current.find((candidate) => candidate.tripId === tripId);
    if (!vehicle) {
      return;
    }
    const target: [number, number] = [vehicle.longitude, vehicle.latitude];
    const bounds = map.getBounds();
    if (bounds && !bounds.contains(target)) {
      map.flyTo({ center: target, zoom: Math.max(map.getZoom(), 13) });
    }
  }, [search.trip, mapReady]);

  return (
    <>
      <div className={styles.container} ref={mapContainerRef} />
      {visibleVehicles.map((vehicle) => {
        const entry = markersRef.current.get(vehicle.id);
        if (!entry) return null;
        return createPortal(<TrainMarker vehicle={vehicle} />, entry.el, vehicle.id);
      })}
    </>
  );
}

export default MapView;

import { useRef, useEffect, type CSSProperties } from 'react';
import { Popover, Text, Badge } from '@mantine/core';
import type { Vehicle } from '@tashboard/shared';
import styles from './TrainMarker.module.css';
import { lineColor } from '../lib/lines';
import { useDashboardSearch } from '../hooks/useDashboardSearch';
import { useNextArrival } from '../hooks/useArrivals';

function statusLabel(status: string): string {
  if (status === 'STOPPED_AT') {
    return 'Stopped at';
  }
  if (status === 'INCOMING_AT') {
    return 'Approaching';
  }
  return 'Next stop';
}

function directionLabel(directionId: number): string {
  return directionId === 1 ? 'Inbound' : 'Outbound';
}

function arrivalText(iso: string): string {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0) {
    return 'now';
  }
  return `in ${minutes} min`;
}

export function TrainMarker({ vehicle }: { vehicle: Vehicle }) {
  const { search, setSearch } = useDashboardSearch();
  const markerRef = useRef<HTMLDivElement | null>(null);
  const open = vehicle.tripId !== '' && search.trip === vehicle.tripId;
  const color = lineColor(vehicle.route);
  const { data: nextArrival, isLoading } = useNextArrival(open ? vehicle.tripId : null);

  useEffect(() => {
    const markerEl = markerRef.current?.parentElement;
    if (!markerEl) {
      return;
    }
    markerEl.style.zIndex = open ? '1000' : '';
  }, [open]);

  const toggle = () => {
    setSearch({ trip: open ? undefined : vehicle.tripId });
  };

  return (
    <div
      ref={markerRef}
      className={styles.root}
      style={
        {
          '--marker-color': color,
          '--marker-bearing': `${vehicle.bearing ?? 0}deg`,
        } as CSSProperties
      }
    >
      <Popover opened={open} position="top" withArrow shadow="md" width={220}>
        <Popover.Target>
          <svg className={styles.marker} viewBox="0 0 18 18" onClick={toggle}>
            <circle cx="9" cy="9" r="5.5" className={styles.body} />
          </svg>
        </Popover.Target>
        <Popover.Dropdown>
          <div className={styles.tooltipHeader}>
            <Badge color={color} variant="filled" size="sm" radius="sm">
              {vehicle.route}
            </Badge>
            {nextArrival && (
              <Text size="xs" c="dimmed">
                {directionLabel(nextArrival.directionId)}
              </Text>
            )}
          </div>
          {isLoading && <Text size="xs">Loading…</Text>}
          {!isLoading && nextArrival && (
            <>
              <Text size="xs">
                {statusLabel(vehicle.status)} {nextArrival.stopName ?? nextArrival.stopId}
              </Text>
              <Text size="xs">Arriving {arrivalText(nextArrival.predictedArrival)}</Text>
            </>
          )}
          {!isLoading && !nextArrival && <Text size="xs">No upcoming arrival</Text>}
        </Popover.Dropdown>
      </Popover>
    </div>
  );
}

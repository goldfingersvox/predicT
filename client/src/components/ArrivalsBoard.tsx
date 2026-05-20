import { useMemo } from 'react';
import { SegmentedControl, Select, Switch, ScrollArea, Text, Badge } from '@mantine/core';
import { useArrivals, type Arrival } from '../hooks/useArrivals';
import { useGeoStops } from '../hooks/useGeoStops';
import { useDashboardSearch } from '../hooks/useDashboardSearch';
import { LINE_OPTIONS } from '../lib/lines';
import styles from './ArrivalsBoard.module.css';

function minutesUntil(iso: string): string {
  const minutes = Math.round((new Date(iso).getTime() - Date.now()) / 60000);
  if (minutes <= 0) {
    return 'due';
  }
  return `${minutes} min`;
}

export function ArrivalsBoard() {
  const { search, setSearch } = useDashboardSearch();
  const line = search.line ?? '';
  const stop = search.stop ?? '';
  const { data: stopsGeoJson } = useGeoStops();
  const { data: arrivals, isLoading, isError } = useArrivals({
    line: line || undefined,
    stop: stop || undefined,
  });

  const stationOptions = useMemo(() => {
    if (!line || !stopsGeoJson) {
      return [];
    }
    return stopsGeoJson.features
      .filter((feature) => feature.properties.lines.some((id) => id.startsWith(line)))
      .map((feature) => ({ value: feature.properties.id, label: feature.properties.name }))
      .sort((a, b) => a.label.localeCompare(b.label));
  }, [line, stopsGeoJson]);

  const selectLine = (value: string) => {
    setSearch({
      line: value || undefined,
      stop: undefined,
      focusLine: value ? search.focusLine : undefined,
    });
  };

  const selectStop = (value: string | null) => {
    setSearch({ stop: value ?? undefined });
  };

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Text fw={700} size="sm">
          Arrivals
        </Text>
        <SegmentedControl size="xs" value={line} onChange={selectLine} data={LINE_OPTIONS} />
        {line && (
          <>
            <Select
              size="xs"
              placeholder="All stations"
              data={stationOptions}
              value={stop || null}
              onChange={selectStop}
              searchable
              clearable
            />
            <Switch
              size="xs"
              label="Show only this line on the map"
              checked={search.focusLine ?? false}
              onChange={(event) =>
                setSearch({ focusLine: event.currentTarget.checked || undefined })
              }
            />
          </>
        )}
      </div>
      <ScrollArea className={styles.list}>
        {isLoading && (
          <Text size="sm" c="dimmed" p="sm">
            Loading…
          </Text>
        )}
        {isError && (
          <Text size="sm" c="red" p="sm">
            Failed to load arrivals.
          </Text>
        )}
        {arrivals && arrivals.length === 0 && (
          <Text size="sm" c="dimmed" p="sm">
            No upcoming arrivals.
          </Text>
        )}
        {arrivals?.map((arrival) => (
          <ArrivalRow
            key={`${arrival.tripId}-${arrival.stopId}`}
            arrival={arrival}
            selected={arrival.tripId === search.trip}
            onSelect={() => setSearch({ trip: arrival.tripId })}
          />
        ))}
      </ScrollArea>
    </div>
  );
}

function ArrivalRow({
  arrival,
  selected,
  onSelect,
}: {
  arrival: Arrival;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <div
      className={`${styles.row} ${selected ? styles.rowSelected : ''}`}
      onClick={onSelect}
    >
      <div className={styles.rowMain}>
        <Badge color={`#${arrival.color}`} variant="filled" size="sm" radius="sm">
          {arrival.routeId}
        </Badge>
        <div className={styles.rowText}>
          <Text size="sm" fw={600} truncate>
            {arrival.headsign ?? arrival.lineName}
          </Text>
          <Text size="xs" c="dimmed" truncate>
            {arrival.stopName ?? arrival.stopId}
          </Text>
        </div>
      </div>
      <Text size="sm" fw={700} className={styles.eta}>
        {minutesUntil(arrival.predictedArrival)}
      </Text>
    </div>
  );
}

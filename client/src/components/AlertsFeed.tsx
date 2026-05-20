import { SegmentedControl, ScrollArea, Text, Badge } from '@mantine/core';
import { useAlerts, type Alert } from '../hooks/useAlerts';
import { useDashboardSearch } from '../hooks/useDashboardSearch';
import { LINE_OPTIONS, lineColor } from '../lib/lines';
import styles from './AlertsFeed.module.css';

function severityColor(severity: number): string {
  if (severity >= 7) {
    return 'red';
  }
  if (severity >= 4) {
    return 'orange';
  }
  return 'gray';
}

function formatEffect(effect: string): string {
  return effect.replace(/_/g, ' ').toLowerCase();
}

export function AlertsFeed() {
  const { search, setSearch } = useDashboardSearch();
  const line = search.alertsLine ?? '';
  const { data: alerts, isLoading, isError } = useAlerts();

  const filtered = alerts?.filter(
    (alert) => !line || alert.routes.some((route) => route.startsWith(line))
  );

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Text fw={700} size="sm">
          Service Alerts
        </Text>
        <SegmentedControl
          size="xs"
          value={line}
          onChange={(value) => setSearch({ alertsLine: value || undefined })}
          data={LINE_OPTIONS}
        />
      </div>
      <ScrollArea className={styles.list}>
        {isLoading && (
          <Text size="sm" c="dimmed" p="sm">
            Loading…
          </Text>
        )}
        {isError && (
          <Text size="sm" c="red" p="sm">
            Failed to load alerts.
          </Text>
        )}
        {filtered && filtered.length === 0 && (
          <Text size="sm" c="dimmed" p="sm">
            No active alerts.
          </Text>
        )}
        {filtered?.map((alert) => (
          <AlertRow key={alert.id} alert={alert} />
        ))}
      </ScrollArea>
    </div>
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  return (
    <div className={styles.row}>
      <div className={styles.rowTop}>
        <Badge color={severityColor(alert.severity)} variant="light" size="sm">
          {formatEffect(alert.effect)}
        </Badge>
        {alert.routes.map((route) => (
          <Badge key={route} color={lineColor(route)} variant="filled" size="sm">
            {route}
          </Badge>
        ))}
      </div>
      <Text size="sm">{alert.header}</Text>
    </div>
  );
}

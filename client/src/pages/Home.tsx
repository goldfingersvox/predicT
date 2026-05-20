import { useState } from 'react';
import { Button } from '@mantine/core';
import MapView from '../components/MapView';
import { ArrivalsBoard } from '../components/ArrivalsBoard';
import { AlertsFeed } from '../components/AlertsFeed';
import styles from './Home.module.css';

type Panel = 'alerts' | 'arrivals';

export function Home() {
  const [openPanel, setOpenPanel] = useState<Panel | null>(null);

  const toggle = (panel: Panel) => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  return (
    <div className={styles.dashboard}>
      <aside
        className={`${styles.leftPanel} ${openPanel === 'alerts' ? styles.panelOpen : ''}`}
      >
        <AlertsFeed />
      </aside>
      <div className={styles.map}>
        <MapView />
      </div>
      <aside
        className={`${styles.rightPanel} ${openPanel === 'arrivals' ? styles.panelOpen : ''}`}
      >
        <ArrivalsBoard />
      </aside>
      {openPanel && (
        <div className={styles.scrim} onClick={() => setOpenPanel(null)} />
      )}
      <div className={styles.toolbar}>
        <Button
          size="sm"
          variant={openPanel === 'alerts' ? 'filled' : 'default'}
          onClick={() => toggle('alerts')}
        >
          Alerts
        </Button>
        <Button
          size="sm"
          variant={openPanel === 'arrivals' ? 'filled' : 'default'}
          onClick={() => toggle('arrivals')}
        >
          Arrivals
        </Button>
      </div>
    </div>
  );
}

type Listener = (msg: unknown) => void;

const channels = new Map<string, Set<Listener>>();
const snapshots = new Map<string, () => unknown>();

export function subscribe(channel: string, fn: Listener) {
  let listeners = channels.get(channel);
  if (!listeners) {
    listeners = new Set();
    channels.set(channel, listeners);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function publish(channel: string, msg: unknown) {
  const listeners = channels.get(channel);
  if (!listeners) return;

  listeners.forEach((fn) => {
    try {
      fn(msg);
    } catch (err) {
      console.error(`realtime listener for '${channel}' threw`, err);
    }
  });
}

export function registerSnapshot(channel: string, provider: () => unknown) {
  snapshots.set(channel, provider);
}

export function getSnapshot(channel: string) {
  const provider = snapshots.get(channel);
  if (!provider) return undefined;

  return provider();
}

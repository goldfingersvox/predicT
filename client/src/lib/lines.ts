export const LINE_COLORS: Record<string, string> = {
  Red: '#DA291C',
  Blue: '#003DA5',
  Orange: '#ED8B00',
  'Green-B': '#00843D',
  'Green-C': '#00843D',
  'Green-D': '#00843D',
  'Green-E': '#00843D',
};

export function lineColor(routeId: string): string {
  return LINE_COLORS[routeId] ?? '#888888';
}

export const LINE_OPTIONS = [
  { label: 'All', value: '' },
  { label: 'Red', value: 'Red' },
  { label: 'Orange', value: 'Orange' },
  { label: 'Blue', value: 'Blue' },
  { label: 'Green', value: 'Green' },
];

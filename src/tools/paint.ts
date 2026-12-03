import type { MessageKey } from '../i18n';

export const paintColors: readonly { value: string; label: MessageKey }[] = [
  { value: '#f25f67', label: 'paint.red' },
  { value: '#ff9f45', label: 'paint.orange' },
  { value: '#f7e44f', label: 'paint.yellow' },
  { value: '#58dc78', label: 'paint.green' },
  { value: '#54bcfa', label: 'paint.blue' },
  { value: '#ef80d6', label: 'paint.pink' },
];

/** Move one color in either direction, wrapping at the ends of the palette. */
export function cyclePaintColor(current: string, direction: 1 | -1): string {
  const index = paintColors.findIndex((color) => color.value === current);
  const next =
    ((index < 0 ? 0 : index) + direction + paintColors.length) %
    paintColors.length;
  return paintColors[next].value;
}

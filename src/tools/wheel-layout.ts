import { wheelItems } from './roster';
import type { Tool } from './types';

export function nextWheelIndex(
  tool: Tool,
  highlighted: number | null,
  key: string,
) {
  const current =
    highlighted ?? wheelItems.findIndex((item) => item.tool === tool);
  const direction = key === 'ArrowRight' || key === 'ArrowDown' ? 1 : -1;
  return (current + direction + wheelItems.length) % wheelItems.length;
}

/** Keep the ten sectors readable on both laptop and ultrawide displays. */
export function wheelLayout(
  width: number,
  height: number,
  x: number,
  y: number,
) {
  const available = Math.max(1, Math.min(width, height) - 24);
  const size = Math.min(
    available,
    Math.max(320, Math.min(width, height) * 0.74),
  );
  const margin = size / 2 + 12;
  return {
    size,
    x: Math.max(margin, Math.min(width - margin, x)),
    y: Math.max(margin, Math.min(height - margin, y)),
  };
}

import type { Point } from '../damage/surfaces';

export function distanceToStroke(point: Point, from: Point, to: Point) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length2 = dx * dx + dy * dy;
  const fraction = length2
    ? Math.max(
        0,
        Math.min(
          1,
          ((point.x - from.x) * dx + (point.y - from.y) * dy) / length2,
        ),
      )
    : 0;
  return Math.hypot(
    point.x - from.x - dx * fraction,
    point.y - from.y - dy * fraction,
  );
}

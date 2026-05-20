import type { Marker } from 'mapbox-gl';
import {
  distanceSquared,
  nearestOnRoute,
  snapNearIndex,
  type LngLat,
  type Polyline,
} from './track';

const RELOCK_DISTANCE = 0.0015;
const RELOCK_DISTANCE_SQ = RELOCK_DISTANCE * RELOCK_DISTANCE;
const EASE_PER_FRAME = 0.04;
const ARRIVED_THRESHOLD = 0.01;

export class TrainAnimator {
  private polyline: Polyline | null = null;
  private currentOffset = 0;
  private targetOffset = 0;
  private lastPoint: LngLat | null = null;
  private animationFrameId: number | null = null;

  constructor(private readonly marker: Marker) {}

  update(point: LngLat, routePolylines: Polyline[]): void {
    if (this.lastPoint && this.lastPoint[0] === point[0] && this.lastPoint[1] === point[1]) {
      return;
    }
    this.lastPoint = point;

    if (routePolylines.length === 0) {
      this.marker.setLngLat(point);
      return;
    }

    if (!this.polyline) {
      this.lockNearest(point, routePolylines);
      return;
    }

    const snappedIndex = snapNearIndex(point, this.polyline, Math.round(this.targetOffset));

    if (distanceSquared(point, this.polyline[snappedIndex]) > RELOCK_DISTANCE_SQ) {
      this.lockNearest(point, routePolylines);
      return;
    }

    this.targetOffset = snappedIndex;
    this.startLoop();
  }

  private lockNearest(point: LngLat, routePolylines: Polyline[]): void {
    const nearestCorner = nearestOnRoute(point, routePolylines);
    if (!nearestCorner) {
      this.marker.setLngLat(point);
      return;
    }
    this.polyline = nearestCorner.polyline;
    this.currentOffset = nearestCorner.index;
    this.targetOffset = nearestCorner.index;
    this.renderAt(nearestCorner.polyline, nearestCorner.index);
  }

  private startLoop(): void {
    if (this.animationFrameId === null) {
      this.animationFrameId = requestAnimationFrame(this.step);
    }
  }

  private step = (): void => {
    const polyline = this.polyline;
    if (!polyline) {
      this.animationFrameId = null;
      return;
    }

    const remaining = this.targetOffset - this.currentOffset;
    if (Math.abs(remaining) < ARRIVED_THRESHOLD) {
      this.currentOffset = this.targetOffset;
      this.renderAt(polyline, this.currentOffset);
      this.animationFrameId = null;
      return;
    }

    this.currentOffset += remaining * EASE_PER_FRAME;
    this.renderAt(polyline, this.currentOffset);
    this.animationFrameId = requestAnimationFrame(this.step);
  };

  private renderAt(polyline: Polyline, offset: number): void {
    if (polyline.length < 2) {
      const onlyCorner = polyline[0];
      if (onlyCorner) {
        this.marker.setLngLat(onlyCorner);
      }
      return;
    }

    const maxIndex = polyline.length - 1;
    const clampedOffset = Math.max(0, Math.min(offset, maxIndex));
    const segmentIndex = Math.min(Math.floor(clampedOffset), maxIndex - 1);
    const segmentProgress = clampedOffset - segmentIndex;
    const segmentStart = polyline[segmentIndex];
    const segmentEnd = polyline[segmentIndex + 1];
    this.marker.setLngLat([
      segmentStart[0] + (segmentEnd[0] - segmentStart[0]) * segmentProgress,
      segmentStart[1] + (segmentEnd[1] - segmentStart[1]) * segmentProgress,
    ]);
  }

  destroy(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }
}

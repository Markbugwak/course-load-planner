import type { Meeting } from '@/data/curriculum';

/**
 * Minutes-to-percentage maths for every timetable in the app.
 *
 * The week grid, the hero's "Saved load" preview and the splash screen all draw
 * class blocks from the same meeting minutes. Each of them used to inline its own
 * copy of `((minute - start) / span) * 100`, which is how three views drift apart
 * the moment one of them rounds differently. These two helpers are the only place
 * that maths lives now.
 *
 * Everything is a percentage of the visible range, never of the day, so a block
 * keeps its height when the track is 14px tall in the preview and 56px an hour in
 * the full grid.
 */

/** A block's box inside a track, as percentages of that track's height. */
export interface BlockBox {
  /** Distance from the top of the track. */
  top: number;
  /** Height of the block. */
  height: number;
}

/**
 * Where one minute falls inside a visible range, as a percentage.
 *
 * The `|| 1` guard keeps a degenerate range (start === end) from producing
 * `Infinity%` in an inline style instead of a number React can render.
 */
export function trackPercent(minute: number, rangeStart: number, rangeEnd: number): number {
  const span = rangeEnd - rangeStart || 1;
  return ((minute - rangeStart) / span) * 100;
}

/**
 * The box a meeting occupies inside a track. Height comes from the meeting's own
 * duration, not from `end - start` of the range, so a 90-minute class is exactly
 * 1.5x a 60-minute one at any track height.
 */
export function blockBox(meeting: Meeting, rangeStart: number, rangeEnd: number): BlockBox {
  const span = rangeEnd - rangeStart || 1;
  return {
    top: ((meeting.start - rangeStart) / span) * 100,
    height: ((meeting.end - meeting.start) / span) * 100,
  };
}

/**
 * The smallest height a block should be drawn at, as a percentage of the track.
 * A 60-minute class inside a 08:00–17:00 range is ~11%, which is fine, but the
 * preview track is only ~126px tall, where that is a 14px sliver. Callers pass
 * their own floor; the maths stays here so the three views agree on the formula.
 */
export function minHeight(percent: number, floor: number): number {
  return Math.max(percent, floor);
}

/**
 * Alias of `blockBox`, named for the shared helper set the spec calls for:
 * `toMinutes`, `overlaps`, `getConflicts`, `getGridRange`, `blockPosition`.
 */
export const blockPosition = blockBox;

import { describe, expect, it, vi } from 'vitest';
import { cancelWatchGesture } from './watchGesture.js';

describe('Watch gesture cancellation', () => {
  it.each(['pointercancel', 'lostpointercapture'])('%s clears an active swipe without completing it', () => {
    const pointerStart = { current: { x: 120, y: 500 } };
    const setDragY = vi.fn();
    const setIsDragging = vi.fn();
    cancelWatchGesture(pointerStart, setDragY, setIsDragging);
    expect(pointerStart.current).toBeNull();
    expect(setDragY).toHaveBeenCalledWith(0);
    expect(setIsDragging).toHaveBeenCalledWith(false);
  });
});

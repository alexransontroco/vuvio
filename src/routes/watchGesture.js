export function cancelWatchGesture(pointerStart, setDragY, setIsDragging) {
  pointerStart.current = null;
  setDragY(0);
  setIsDragging(false);
}

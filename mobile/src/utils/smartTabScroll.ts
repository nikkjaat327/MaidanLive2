import type { ComponentRef } from 'react';
import type { ScrollView } from 'react-native';

export interface TabLayoutRect {
  x: number;
  width: number;
}

/**
 * Smartly scrolls a horizontal tab strip so the active tab is centered AND
 * both immediate neighboring tabs (prev & next) stay fully visible whenever
 * the viewport is wide enough to hold them.
 */
export function scrollTabIntoSmartView(
  scrollRef: React.RefObject<ComponentRef<typeof ScrollView> | null>,
  viewportWidth: number,
  contentWidth: number,
  layouts: Record<string, TabLayoutRect>,
  orderedKeys: readonly string[],
  activeKey: string,
  animated = true
): void {
  const scroller = scrollRef.current;
  const active = layouts[activeKey];
  if (!scroller || !active || viewportWidth <= 0) return;

  const idx = orderedKeys.indexOf(activeKey);
  const edgePad = 14;
  const maxScroll = Math.max(0, contentWidth > 0 ? contentWidth - viewportWidth : active.x + active.width);

  // Start by centering the active button in the viewport
  let targetX = active.x - viewportWidth / 2 + active.width / 2;

  // Ensure both immediate neighbors (previous & next) fit fully inside view
  if (idx >= 0) {
    const prev = idx > 0 ? layouts[orderedKeys[idx - 1]] : undefined;
    const next = idx < orderedKeys.length - 1 ? layouts[orderedKeys[idx + 1]] : undefined;

    const minLeft = (prev ? prev.x : active.x) - edgePad;
    const maxRight = (next ? next.x + next.width : active.x + active.width) + edgePad;
    const span = maxRight - minLeft;

    if (span <= viewportWidth) {
      // Both neighbors fit: center the trio and shift only if needed
      if (targetX > minLeft) targetX = minLeft;
      if (targetX + viewportWidth < maxRight) targetX = maxRight - viewportWidth;
      // Prefer balanced centering of the active tab while keeping both neighbors inside
      const centered = active.x - viewportWidth / 2 + active.width / 2;
      if (centered <= minLeft && centered + viewportWidth >= maxRight) {
        targetX = centered;
      }
    } else {
      // Viewport is very narrow: center active tab directly
      targetX = active.x - viewportWidth / 2 + active.width / 2;
    }
  }

  const clamped =
    contentWidth > 0
      ? Math.max(0, Math.min(maxScroll, targetX))
      : Math.max(0, targetX);

  scroller.scrollTo({ x: clamped, animated });
}

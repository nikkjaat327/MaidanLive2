const SCROLL_EPS = 1;

/**
 * Computes the ideal horizontal scrollLeft for a scrollable tab/filter strip
 * so the active item stays 100% visible and adjacent items peek cleanly when space allows.
 */
export function computeSmartTabScrollLeft(
  container: HTMLElement,
  elements: HTMLElement[],
  activeIndex: number
): number | null {
  if (activeIndex < 0 || activeIndex >= elements.length) return null;

  const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
  if (maxScroll <= SCROLL_EPS) return null;

  const currentScroll = container.scrollLeft;
  const containerRect = container.getBoundingClientRect();
  const containerWidth = containerRect.width;
  if (containerWidth <= 0) return null;

  const activeRect = elements[activeIndex].getBoundingClientRect();
  const prevRect = activeIndex > 0 ? elements[activeIndex - 1].getBoundingClientRect() : null;
  const nextRect =
    activeIndex < elements.length - 1
      ? elements[activeIndex + 1].getBoundingClientRect()
      : null;

  const activeCenter = (activeRect.left + activeRect.right) / 2;
  const containerCenter = (containerRect.left + containerRect.right) / 2;
  const centerDelta = activeCenter - containerCenter;

  const spanLeft = prevRect ? prevRect.left : activeRect.left;
  const spanRight = nextRect ? nextRect.right : activeRect.right;
  const fullSpanFits = spanRight - spanLeft <= containerWidth;

  let chosenDelta: number | null = null;

  if (fullSpanFits) {
    const reqAlreadyVisible =
      spanLeft >= containerRect.left - SCROLL_EPS &&
      spanRight <= containerRect.right + SCROLL_EPS;

    if (reqAlreadyVisible) return null;

    const validDeltaMin = spanRight - containerRect.right;
    const validDeltaMax = spanLeft - containerRect.left;
    chosenDelta = Math.max(validDeltaMin, Math.min(centerDelta, validDeltaMax));
  } else if (activeRect.width <= containerWidth) {
    const activeValidMin = activeRect.right - containerRect.right;
    const activeValidMax = activeRect.left - containerRect.left;
    const activeVisible =
      activeRect.left >= containerRect.left - SCROLL_EPS &&
      activeRect.right <= containerRect.right + SCROLL_EPS;
    const prevHidden = Boolean(prevRect && prevRect.left < containerRect.left - SCROLL_EPS);
    const nextHidden = Boolean(nextRect && nextRect.right > containerRect.right + SCROLL_EPS);

    if (activeVisible && !prevHidden && !nextHidden) return null;

    chosenDelta = Math.max(activeValidMin, Math.min(centerDelta, activeValidMax));
  } else {
    if (
      activeRect.left >= containerRect.left - SCROLL_EPS &&
      activeRect.left <= containerRect.left + SCROLL_EPS
    ) {
      return null;
    }
    chosenDelta = activeRect.left - containerRect.left;
  }

  if (chosenDelta === null) return null;

  const targetScroll = Math.max(0, Math.min(currentScroll + chosenDelta, maxScroll));
  if (Math.abs(targetScroll - currentScroll) <= SCROLL_EPS) return null;

  return targetScroll;
}

/**
 * Finds the nearest horizontally scrollable ancestor of a clicked tab/chip
 * and smoothly scrolls it using the same Home-bar smart centering logic.
 */
export function scrollTabIntoSmartView(
  el: HTMLElement | null | undefined,
  smooth = true
): void {
  if (!el || typeof window === 'undefined') return;

  let container: HTMLElement | null = el.parentElement;
  while (container && container !== document.body) {
    const style = window.getComputedStyle(container);
    const isScrollableX =
      (style.overflowX === 'auto' || style.overflowX === 'scroll') &&
      container.scrollWidth > container.clientWidth + SCROLL_EPS;
    if (isScrollableX) break;
    container = container.parentElement;
  }

  if (!container || container === document.body) return;

  // Prefer direct sibling buttons/links when available, otherwise search inside the scrollable strip
  let itemContainer: HTMLElement = container;
  if (el.parentElement && el.parentElement !== container && container.contains(el.parentElement)) {
    itemContainer = el.parentElement;
  }

  const elements = Array.from(itemContainer.children).filter(
    (node): node is HTMLElement =>
      node instanceof HTMLElement &&
      (node.tagName === 'BUTTON' || node.tagName === 'A' || node.getAttribute('role') === 'tab')
  );

  const activeIndex = elements.indexOf(el);
  if (activeIndex < 0) return;

  const targetScroll = computeSmartTabScrollLeft(container, elements, activeIndex);
  if (targetScroll === null) return;

  container.scrollTo({
    left: targetScroll,
    behavior: smooth ? 'smooth' : 'auto',
  });
}

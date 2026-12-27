import { useEffect, useRef } from 'react';
import { getLenis } from '../lib/smoothScroll';

const GLIDE_S = 1.15; // how long the glide into a card takes
const MIN_PULL = 0.5; // scroll speed right at a card (half of normal): the "resistance"
const PULL_ZONE = 0.22; // resistance fades out over this fraction of the distance between cards
const SETTLE_MS = 170; // after the wheel goes quiet this long, glide the card in
const COMMIT_PX = 14; // move at least this far from a card and the next one comes in

// Moves the moment you scroll (no laggy ease-in), then settles slowly and softly.
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const glideEase = (t) => 0.5 * easeInOutCubic(t) + 0.5 * easeOutCubic(t);

/**
 * Measures where each stacking card slides in and locks, and adds "lock-in":
 * scrolling stays free, but is held back near each card (a soft detent), and once
 * you stop, the page glides on to the card in the direction you were going.
 * Returns a ref with the measured geometry (scroll positions in px):
 *   coverStarts[i] — card i's top enters the bottom of the window
 *   locks[i]       — card i reaches its sticky position (fully locked)
 */
export function useStackSnap(stackRef, enabled) {
  const geoRef = useRef(null);

  // Geometry
  useEffect(() => {
    const stack = stackRef.current;
    if (!enabled || !stack) return;

    const compute = () => {
      const items = [...stack.querySelectorAll(':scope > .stack-item')];
      if (!items.length) return;
      const vh = window.innerHeight;
      const gap = parseFloat(getComputedStyle(stack).rowGap) || 0;
      const itemH = items[0].offsetHeight;
      const stackTop = stack.getBoundingClientRect().top + window.scrollY;
      // Sticky items report their stuck position, so derive the natural flow position.
      const flowTops = items.map((_, i) => stackTop + i * (itemH + gap));
      const stickyTops = items.map((item) => parseFloat(getComputedStyle(item).top) || 0);
      geoRef.current = {
        coverStarts: flowTops.map((t) => t - vh),
        locks: flowTops.map((t, i) => Math.round(t - stickyTops[i])),
      };
    };
    compute();

    const ro = new ResizeObserver(compute);
    ro.observe(stack);
    window.addEventListener('resize', compute);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', compute);
    };
  }, [stackRef, enabled]);

  // Lock-in (needs Lenis, which App creates after this effect runs — wait a frame).
  useEffect(() => {
    if (!enabled) return;
    let cleanup = () => {};
    const raf = requestAnimationFrame(() => {
      const lenis = getLenis();
      if (!lenis) return;

      let gliding = false;
      let glideTimer = null;
      let idleTimer = null;
      let settleTimer = null;
      let lastY = lenis.scroll;
      let lastDir = 1;

      const stopGlide = () => {
        gliding = false;
        clearTimeout(glideTimer);
      };

      const glideTo = (target) => {
        gliding = true;
        clearTimeout(idleTimer);
        clearTimeout(settleTimer);
        clearTimeout(glideTimer);
        glideTimer = setTimeout(stopGlide, GLIDE_S * 1000 + 400); // safety net
        lenis.scrollTo(target, {
          duration: GLIDE_S,
          easing: glideEase,
          force: true,
          onComplete: stopGlide,
        });
      };

      // How much of each wheel notch gets through at `pos`: little right at a card,
      // fading back to normal as you pull away from it. Outside the stack: all of it.
      const pullAt = (pos) => {
        const points = geoRef.current?.locks;
        if (!points?.length) return 1;
        const vh = window.innerHeight;
        if (pos < points[0] - vh * 0.5 || pos > points[points.length - 1] + vh * 0.5) return 1;
        const step = points.length > 1 ? points[1] - points[0] : vh;
        const near = Math.min(...points.map((p) => Math.abs(p - pos)));
        const t = Math.min(1, near / (step * PULL_ZONE));
        return MIN_PULL + (1 - MIN_PULL) * t * t * (3 - 2 * t);
      };

      const onWheel = (data) => {
        const { event } = data;
        if (event.type !== 'wheel' || event.ctrlKey || !data.deltaY) return true;
        if (gliding) stopGlide(); // you scrolled again: you're in charge, the glide gives way
        lastDir = Math.sign(data.deltaY);
        data.deltaY *= pullAt(lenis.targetScroll); // Lenis reads the delta after this hook
        clearTimeout(settleTimer);
        settleTimer = setTimeout(trySnap, SETTLE_MS);
        return true;
      };

      // Once scrolling stops inside the stack (wheel, scrollbar or keys), glide on to the
      // card in the direction of travel. A tiny nudge springs back instead.
      const trySnap = () => {
        const points = geoRef.current?.locks;
        if (!points?.length || gliding) return;
        const y = lenis.targetScroll; // where the scroll is heading, not where it is mid-ease
        const vh = window.innerHeight;
        const first = points[0];
        const last = points[points.length - 1];
        if (points.some((p) => Math.abs(p - y) < 2)) return;

        let target = null;
        if (y < first) {
          if (lastDir > 0 && y > first - vh * 0.35) target = first;
        } else if (y > last) {
          if (lastDir < 0 && y < last + vh * 0.3) target = last;
        } else {
          let k = 0;
          while (k < points.length - 2 && y >= points[k + 1]) k++;
          const a = points[k];
          const b = points[k + 1];
          if (lastDir > 0) target = y - a > COMMIT_PX ? b : a;
          else target = b - y > COMMIT_PX ? a : b;
        }
        if (target != null) glideTo(target);
      };

      // Lenis resets its own `direction` to 0 once it settles, so remember the last real one.
      const onScroll = () => {
        const y = lenis.scroll;
        const moved = y - lastY;
        lastY = y;
        if (gliding) return;
        if (Math.abs(moved) > 0.5) lastDir = Math.sign(moved);
        clearTimeout(idleTimer);
        idleTimer = setTimeout(trySnap, 180);
      };

      const prevVirtualScroll = lenis.options.virtualScroll;
      lenis.options.virtualScroll = onWheel;
      const unsubscribe = lenis.on('scroll', onScroll);

      cleanup = () => {
        lenis.options.virtualScroll = prevVirtualScroll;
        unsubscribe?.();
        clearTimeout(idleTimer);
        clearTimeout(settleTimer);
        clearTimeout(glideTimer);
      };
    });

    return () => {
      cancelAnimationFrame(raf);
      cleanup();
    };
  }, [enabled]);

  return geoRef;
}

import Lenis from 'lenis';
import { prefersReducedMotion } from './motionPref';

// Single Lenis instance for buttery wheel scrolling.
// Skipped entirely when the visitor prefers reduced motion.
let lenis = null;

export function initSmoothScroll() {
  if (typeof window === 'undefined' || lenis) return lenis;
  if (prefersReducedMotion()) return null;

  lenis = new Lenis({
    autoRaf: true,
    anchors: true, // smooth-scroll in-page links like #projects
    lerp: 0.09, // a touch softer than Lenis' default 0.1
    // Lenis has its own reduced-motion check that makes every glide jump instantly.
    // motionPref.js already decided whether Lenis should run at all, so don't double up.
    respectReducedMotion: false,
  });
  return lenis;
}

export function getLenis() {
  return lenis;
}

export function destroySmoothScroll() {
  lenis?.destroy();
  lenis = null;
}

// Dev only: when Vite hot-swaps this file, kill the old instance so two Lenis
// loops never fight over the page (that makes glides snap back).
if (import.meta.hot) import.meta.hot.dispose(() => destroySmoothScroll());

export function scrollToTarget(target) {
  if (lenis) {
    lenis.scrollTo(target);
    return;
  }
  if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior: 'smooth' });
  } else {
    document.querySelector(target)?.scrollIntoView({ behavior: 'smooth' });
  }
}

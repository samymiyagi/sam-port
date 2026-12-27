import { useSyncExternalStore } from 'react';

/*
  One switch for the whole site's reduced-motion behaviour.

  IGNORE_REDUCED_MOTION = true  → everyone gets the full-motion version.
  IGNORE_REDUCED_MOTION = false → visitors whose system asks for reduced motion
    (e.g. Windows "Animation effects" off) get a calmer version: fades and colour
    changes stay; smooth scrolling, lock-in, card scaling and parallax are
    switched off.

  Full motion is ON deliberately — the site owner chose it so the animations show
  for every visitor. Don't flip this back without asking.
*/
export const IGNORE_REDUCED_MOTION = true;

const QUERY = '(prefers-reduced-motion: reduce)';

export function prefersReducedMotion() {
  if (IGNORE_REDUCED_MOTION || typeof window === 'undefined') return false;
  return window.matchMedia(QUERY).matches;
}

function subscribe(onChange) {
  const mq = window.matchMedia(QUERY);
  mq.addEventListener('change', onChange);
  return () => mq.removeEventListener('change', onChange);
}

export function useReducedMotionPref() {
  return useSyncExternalStore(subscribe, prefersReducedMotion, () => false);
}

// Mirrors the preference onto <html class="reduce-motion"> so CSS follows the same switch.
export function syncReducedMotionClass() {
  const apply = () => document.documentElement.classList.toggle('reduce-motion', prefersReducedMotion());
  apply();
  return subscribe(apply);
}

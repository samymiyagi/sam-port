import { useEffect } from 'react';

// Adds `.visible` to reveal targets the first time they enter the viewport.
// Targets: .reveal (fade-up blocks), .sh (section headers), .stagger (parents of .stagger-item)
const SELECTOR = '.reveal, .sh, .stagger';

export function useScrollReveal() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            observer.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -8% 0px' }
    );

    // Wait a frame so every section has rendered
    const raf = requestAnimationFrame(() => {
      document.querySelectorAll(SELECTOR).forEach((el) => observer.observe(el));
    });

    return () => {
      cancelAnimationFrame(raf);
      observer.disconnect();
    };
  }, []);
}

import { useEffect, useState } from 'react';
import { motion } from 'motion/react';

const LINKS = [
  { id: 'projects', label: 'Projects' },
  { id: 'skills',   label: 'Skills' },
  { id: 'about',    label: 'About' },
  { id: 'contact',  label: 'Contact' },
];

export default function Navbar() {
  const [active, setActive] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Scroll progress bar, nav background, back-to-top visibility
  useEffect(() => {
    const bar = document.getElementById('progress-bar');
    const backTop = document.getElementById('back-top');
    let ticking = false;

    const update = () => {
      ticking = false;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct = total > 0 ? window.scrollY / total : 0;
      if (bar) bar.style.transform = `scaleX(${pct})`;
      backTop?.classList.toggle('show', window.scrollY > 600);
      setScrolled(window.scrollY > 20);
    };
    const onScroll = () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  // Highlight the section currently in the middle of the viewport
  useEffect(() => {
    const sections = ['hero', ...LINKS.map((l) => l.id)]
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id === 'hero' ? null : e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    sections.forEach((s) => observer.observe(s));
    return () => observer.disconnect();
  }, []);

  // Close the mobile menu on Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      <nav id="main-nav" className={scrolled ? 'scrolled' : ''} aria-label="Main">
        <div className="nav-inner">
          <a href="#hero" className="nav-logo" aria-label="Back to top">Sammy.Ryota</a>

          <div className="nav-links">
            {LINKS.map((l) => (
              <a
                key={l.id}
                href={`#${l.id}`}
                className={`nav-link${active === l.id ? ' active' : ''}`}
                aria-current={active === l.id ? 'true' : undefined}
              >
                {l.label}
                {active === l.id && (
                  <motion.span
                    layoutId="nav-underline"
                    className="nav-underline"
                    transition={{ type: 'spring', duration: 0.45, bounce: 0.15 }}
                  />
                )}
              </a>
            ))}
          </div>

          <button
            type="button"
            className="nav-menu-btn"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setMenuOpen((o) => !o)}
          >
            <span className="bars"><span /><span /></span>
          </button>
        </div>
      </nav>

      <div id="mobile-menu" className={`mobile-menu${menuOpen ? ' open' : ''}`} aria-hidden={!menuOpen}>
        {LINKS.map((l, i) => (
          <a
            key={l.id}
            href={`#${l.id}`}
            className={active === l.id ? 'active' : ''}
            tabIndex={menuOpen ? 0 : -1}
            onClick={() => setMenuOpen(false)}
          >
            {l.label}
            <span className="idx">{String(i + 1).padStart(2, '0')}</span>
          </a>
        ))}
      </div>
    </>
  );
}

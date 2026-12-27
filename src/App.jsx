import { useEffect } from 'react';
import { useScrollReveal } from './hooks/useScrollReveal';
import { initSmoothScroll, destroySmoothScroll, scrollToTarget } from './lib/smoothScroll';
import { syncReducedMotionClass } from './lib/motionPref';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import Marquee from './components/Marquee';
import Projects from './components/Projects';
import Skills from './components/Skills';
import About from './components/About';
import Contact from './components/Contact';
import Footer from './components/Footer';
import ClickSpark from './components/ClickSpark';
import MoltenMetal from './components/MoltenMetal';
import sleepyGif from './assets/sleepy.gif';

export default function App() {
  useScrollReveal();

  useEffect(() => syncReducedMotionClass(), []);

  useEffect(() => {
    initSmoothScroll();
    return destroySmoothScroll;
  }, []);

  return (
    <ClickSpark
      sparkColor="#ebcce3"
      sparkSize={10}
      sparkRadius={15}
      sparkCount={8}
      duration={400}
      easing="ease-out"
      extraScale={1.2}
    >
      {/* Molten Metal animated background — fixed, sits behind everything */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }}>
        <MoltenMetal color1="#1c1d1c" color2="#a07e99" color3="#EDF1D6" />
      </div>

      <div id="progress-bar" />

      <img className="floating-sprite" src={sleepyGif} alt="" aria-hidden="true" />

      <button id="back-top" aria-label="Back to top" onClick={() => scrollToTarget(0)}>
        <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 15l-6-6-6 6" />
        </svg>
      </button>

      <Navbar />

      <main>
        <Hero />
        <Marquee />
        <Projects />
        <Skills />
        <About />
        <Contact />
      </main>

      <Footer />
    </ClickSpark>
  );
}

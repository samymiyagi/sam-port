import { useTypewriter } from '../hooks/useTypewriter';

export default function Hero() {
  const text = useTypewriter();

  return (
    <section id="hero" aria-label="Introduction">
      <div className="hero-content">
        <p className="hero-eyebrow">
          <span className="eyebrow-line" />
          <span>BSIT · SOFTWARE · <span className="eyebrow-neust">NEUST</span></span>
        </p>

        <h1 className="hero-name">
          <span className="line-1">Samuel</span>
          <span className="line-2">Salvatierra</span>
        </h1>

        <div className="hero-role-wrap">
          <span className="prompt">&gt;</span>
          <span id="typewriter">{text}</span>
          <span id="typewriter-cursor" />
        </div>

        <p className="hero-sub">
          Passionate IT student building games,<br />
          office, and web applications.<br />
          Turning ideas into code, one project at a time.
        </p>

        <div className="hero-skills">
          {['HTML / CSS / JS', 'Python', 'Unity / C#', 'C++', 'MySQL', 'Tkinter', 'Pygame'].map(
            (skill) => (
              <span className="skill-pill" key={skill}>{skill}</span>
            )
          )}
        </div>

        <div className="hero-cta">
          <a href="#projects" className="btn-primary"><span>View Projects</span></a>
          <a href="#contact" className="btn-ghost"><span>Contact Me</span></a>
        </div>
      </div>

      <a href="#projects" className="hero-scroll" aria-label="Scroll to projects">
        <span className="track" aria-hidden="true" />
        Scroll
      </a>
    </section>
  );
}

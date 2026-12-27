import { useState } from 'react';
import SectionHeader from './SectionHeader';
import idleGif from '../assets/idle1.gif';

const devicon = (name, variant = 'original') =>
  `https://cdn.jsdelivr.net/gh/devicons/devicon@latest/icons/${name}/${name}-${variant}.svg`;

// Project anchors live in Projects.jsx as id="project-<id>"
const P = {
  fittech:   { label: 'FitTech',        href: '#project-fittech' },
  ivory:     { label: 'Ivory',          href: '#project-ivory' },
  wrongWake: { label: 'Wrong Wake',     href: '#project-wrong-wake' },
  cave:      { label: '1000 Meters Down A Cave', href: '#project-roblox-cave' },
  unity2d:   { label: '2D Indie Game',  href: '#project-unity-2d' },
  heat:      { label: 'Heat Advisory',  href: '#project-heat-advisory' },
  valorant:  { label: 'Agent Explorer', href: '#project-valorant-agents' },
  neust:     { label: 'NEUST Seal',     href: '#project-neust-seal' },
  cafe:      { label: 'Isometric Café', href: '#project-cafe' },
  japan:     { label: 'Japan House',    href: '#project-japan-house' },
  viewer:    { label: 'Terrarium',      href: '#project-terrarium' },
  site:      { label: 'this portfolio', href: '#hero' },
};

const groups = [
  {
    title: 'Languages',
    items: [
      { name: 'HTML & CSS', icon: devicon('html5'),      used: [P.fittech, P.site] },
      { name: 'JavaScript', icon: devicon('javascript'), used: [P.ivory, P.heat, P.site] },
      { name: 'TypeScript', icon: devicon('typescript'), used: [P.valorant] },
      { name: 'Python',     icon: devicon('python'),     used: [P.heat] },
      { name: 'C#',         icon: devicon('csharp'),     used: [P.wrongWake, P.unity2d] },
      { name: 'Luau',       icon: devicon('luau'),       used: [P.cave] },
      { name: 'PHP',        icon: devicon('php'),        used: [P.fittech] },
      { name: 'Java',       icon: devicon('java'),       used: [P.fittech] },
      { name: 'C++',        icon: devicon('cplusplus'),  note: 'Systems programming' },
    ],
  },
  {
    title: 'Frameworks & engines',
    items: [
      { name: 'Unity',              icon: devicon('unity'), invert: true, used: [P.wrongWake, P.unity2d] },
      { name: 'Roblox Studio',      mono: 'Rb', used: [P.cave] },
      { name: 'React / React Native', icon: devicon('react'), used: [P.ivory, P.site] },
      { name: 'Angular & Ionic',    icon: devicon('angular'), used: [P.valorant] },
      { name: 'FastAPI',            icon: devicon('fastapi'), used: [P.heat] },
      { name: 'Three.js',           icon: devicon('threejs'), invert: true, used: [P.neust, P.cafe, P.japan, P.viewer] },
      { name: 'JavaFX',             mono: 'FX', used: [P.fittech] },
      { name: 'Tkinter',            mono: 'Tk', note: 'Desktop GUI apps' },
      { name: 'Pygame',             mono: 'Pg', note: '2D games' },
    ],
  },
  {
    title: 'Data & tools',
    items: [
      { name: 'MySQL',        icon: devicon('mysql'),    used: [P.fittech] },
      { name: 'Supabase',     icon: devicon('supabase'), used: [P.ivory] },
      { name: 'Expo',         icon: devicon('expo'), invert: true, used: [P.ivory] },
      { name: 'Git & GitHub', icon: devicon('git'),      note: 'Version control' },
      { name: 'Vite',         icon: devicon('vitejs'),   used: [P.site] },
    ],
  },
];

function SkillLogo({ item }) {
  const [failed, setFailed] = useState(false);
  const fallback = item.mono ?? item.name.slice(0, 2);

  return (
    <span className={`skill-logo${item.invert ? ' invert' : ''}`} aria-hidden="true">
      {item.icon && !failed ? (
        <img src={item.icon} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <span className="mono-fallback">{fallback}</span>
      )}
    </span>
  );
}

export default function Skills() {
  return (
    <section id="skills">
      <div className="wrap">
        <SectionHeader
          index="02"
          label="Tech stack"
          title="Skills & tools"
          accent={['tools']}
          desc="What I build with, and where you can see it in action."
          sprite={idleGif}
        />

        <div className="skills-groups stagger">
          {groups.map((g, gi) => (
            <div className="skill-group stagger-item" style={{ '--i': gi }} key={g.title}>
              <div className="sg-head">
                <h3 className="sg-title">{g.title}</h3>
                <span className="sg-count">{String(g.items.length).padStart(2, '0')}</span>
              </div>
              <ul>
                {g.items.map((item) => (
                  <li className="skill-row" key={item.name}>
                    <SkillLogo item={item} />
                    <div className="skill-info">
                      <div className="skill-name">{item.name}</div>
                      <div className="skill-used">
                        {item.used ? (
                          <>
                            Used in{' '}
                            {item.used.map((u, idx) => (
                              <span key={u.label}>
                                <a href={u.href}>{u.label}</a>
                                {idx < item.used.length - 1 && ', '}
                              </span>
                            ))}
                          </>
                        ) : (
                          item.note
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

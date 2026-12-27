import SectionHeader from './SectionHeader';
import witchyGif from '../assets/witchy.gif';

const stats = [
  { num: '11', label: 'Projects built',  sub: 'Web, mobile, desktop & games' },
  { num: '9', label: 'Languages',       sub: 'JS, TS, Python, C#, Luau, PHP, Java, C++, SQL' },
  { num: '4', label: 'Platforms',       sub: 'Web · Android · Desktop · PC games' },
  { num: '1', label: 'Live product',    sub: 'fittech.space' },
];

// Ordered by area rather than date. Add years here if you want a dated timeline.
const path = [
  { step: 'Start',  text: <>Began <strong>BS Information Technology</strong> at NEUST</> },
  { step: 'Python', text: <>First desktop apps and games in <strong>Python</strong>: a Tkinter calculator and a Pygame snake</> },
  { step: 'Games',  text: <>Moved into <strong>Unity &amp; C#</strong>: a 2D story game and the horror game Wrong Wake</> },
  { step: 'Web',    text: <>Shipped <strong>FitTech</strong>, a full-stack gym management system that&apos;s live today</> },
  { step: 'Mobile', text: <>Built <strong>Ivory</strong>, a React Native app for small food businesses</> },
  { step: '3rd year', text: <>Group case studies: a <strong>school heat advisory</strong> system and a <strong>Valorant agent</strong> app</> },
  { step: 'Roblox', text: <>Published <strong>Survive 1000 Meters Down A Cave</strong>, a co-op survival game</> },
];

export default function About() {
  return (
    <section id="about">
      <div className="wrap">
        <SectionHeader
          index="03"
          label="Background"
          title="About me"
          accent={['me']}
          sprite={witchyGif}
        />

        <div className="about-grid">
          <div className="about-text reveal">
            <p className="lead">
              Hey, I&apos;m <strong>Sam</strong>, an IT student at NEUST who loves turning ideas
              into real, working things.
            </p>
            <p>
              I&apos;ve been exploring different corners of tech: game development in Unity,
              Python apps and games, full-stack web with PHP and MySQL, and mobile apps with React
              Native. Low-level C++ is in the mix too. My favourite part is the moment something
              finally runs.
            </p>
            <div className="goals-block">
              <h4>Career goals</h4>
              <p>
                My goal is to become a skilled full-stack developer and contribute to meaningful
                projects in the tech industry. I&apos;m eager to keep learning, growing, and
                innovating through collaboration and hands-on experience.
              </p>
            </div>
          </div>

          <div className="stagger">
            <div className="stats">
              {stats.map((s, i) => (
                <div className="stat stagger-item" style={{ '--i': i }} key={s.label}>
                  <div className="stat-num">{s.num}</div>
                  <div className="stat-label">{s.label}</div>
                  <div className="stat-sub">{s.sub}</div>
                </div>
              ))}
            </div>

            <div className="path">
              <p className="path-title stagger-item" style={{ '--i': 4 }}>My path so far</p>
              <ol className="path-list">
                {path.map((p, i) => (
                  <li className="path-item stagger-item" style={{ '--i': i + 5 }} key={p.step}>
                    <div className="path-step">{p.step}</div>
                    <div className="path-text">{p.text}</div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

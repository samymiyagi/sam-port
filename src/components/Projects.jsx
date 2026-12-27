import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'motion/react';
import { useReducedMotionPref } from '../lib/motionPref';
import SectionHeader from './SectionHeader';
import { useStackSnap } from '../hooks/useStackSnap';
import witchyGif from '../assets/witchy.gif';
import unityImg from '../assets/unity.webp';
import unity2dThumb from '../assets/unity2d-thumb.webp';
import fittechImg from '../assets/fittech.webp';
import ivoryImg from '../assets/ivory.webp';
import heatImg from '../assets/heat-advisory.webp';
import caveImg from '../assets/roblox-cave.webp';
import valorantImg from '../assets/valorant-agents.webp';
import terrariumGLB from '../assets/smol_ame_in_an_upcycled_terrarium_hololiveen.glb';
import neustGLB from '../assets/models/neust_seal.glb';
import cafeGLB from '../assets/models/isometric_cafe.glb';
import japanHouseGLB from '../assets/models/japan_house.glb';

// The 3D engine is most of the site's code, so it's only fetched when the 3D section gets close
const ModelViewer = lazy(() => import('./ModelViewer'));

// Playable copies of the case studies, served from public/demos
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/'); // the configured base has no trailing slash
const demo = (name) => `${base}demos/${name}/index.html`;

/* ── Flagship projects (stacking cards) ─────────────────────── */
const flagship = [
  {
    id: 'fittech',
    category: 'Full-stack web app',
    status: 'Live',
    title: 'FitTech',
    pitch:
      'A complete gym management platform for modern fitness centers, from member check-ins at the front desk to the product shop.',
    features: [
      'Member check-ins and membership renewal workflows',
      'Trainer scheduling and member management',
      'Product shop with sales and revenue tracking',
    ],
    tech: ['PHP', 'MySQL', 'JavaFX'],
    frame: 'browser',
    ratio: 1230 / 538, // screenshot width / height, so the frame can fit it whole
    url: 'fittech.space',
    src: fittechImg,
    alt: 'FitTech landing page',
    tint: '34, 211, 238',
    actions: [{ label: 'Visit live site', href: 'https://fittech.space/' }],
  },
  {
    id: 'ivory',
    category: 'Mobile app',
    status: 'Expo build',
    title: 'Ivory: Tinda & Earn',
    pitch:
      'A mobile app for small food businesses like bakeries, food carts and vendors. It tracks what they make, sell and earn.',
    features: [
      'Production, sales and inventory tracking with batches',
      'Automatic cost and profit calculation',
      'Low-stock alerts, sales reports and CSV / Excel export',
    ],
    tech: ['React Native', 'Expo', 'Supabase'],
    frame: 'phone',
    src: ivoryImg,
    alt: 'Ivory mobile app dashboard',
    tint: '110, 205, 150',
    actions: [
      {
        label: 'View build',
        href: 'https://expo.dev/accounts/samyboiryota/projects/ivory-app/builds/a044420d-9394-4f4f-9774-50702198e7ad',
      },
    ],
  },
  {
    id: 'wrong-wake',
    category: 'Game · First-person horror',
    status: 'On itch.io',
    title: 'Wrong Wake',
    pitch:
      'A first-person horror experience built in Unity, where lighting and atmosphere do the heavy lifting.',
    features: [
      'First-person gameplay scripted in C#',
      'Atmospheric lighting and environment design',
      'Published and playable on itch.io',
    ],
    tech: ['Unity', 'C#'],
    frame: 'screen',
    src: unityImg,
    ratio: 1186 / 669,
    alt: 'Wrong Wake horror game screenshot',
    tint: '239, 96, 74',
    actions: [{ label: 'Play on itch.io', href: 'https://samyyboii.itch.io/wrong-wake' }],
  },
  {
    id: 'roblox-cave',
    category: 'Game · Co-op survival',
    status: 'On Roblox',
    title: 'Survive 1000 Meters Down A Cave',
    pitch:
      'A Roblox survival horror game. You and your friends try to make it 1,000 meters down a cave alive.',
    features: [
      'Multiplayer survival with your Roblox connections',
      'Depth meter and shrine markers to guide the way down',
      'Published and playable on Roblox',
    ],
    tech: ['Roblox Studio', 'Luau'],
    frame: 'screen',
    ratio: 684 / 395,
    src: caveImg,
    alt: 'Survive 1000 Meters Down A Cave gameplay, 372 meters deep',
    tint: '214, 62, 44',
    actions: [{
      label: 'Play on Roblox',
      href: 'https://www.roblox.com/share?code=00f5739763bac14284e63a3f75b8c407&type=ExperienceDetails&stamp=1798335191091',
    }],
  },
  {
    id: 'unity-2d',
    category: 'Game · 2D indie',
    status: 'In progress',
    title: '2D Indie Game',
    pitch:
      'A 2D interactive game with dialogue and level design, all implemented from scratch in Unity.',
    features: [
      'Dialogue system for character interactions',
      'Hand-built levels and interactable objects',
      'Gameplay logic written in C#',
    ],
    tech: ['Unity', 'C#', '2D'],
    frame: 'screen',
    src: unity2dThumb,
    ratio: 1279 / 719,
    alt: '2D Unity game in the editor',
    tint: '245, 172, 84',
    actions: [],
  },
  {
    id: 'heat-advisory',
    category: 'Full-stack web app',
    status: '3rd-year case study',
    title: 'School Heat Advisory',
    pitch:
      'A heat monitoring site for schools in Cabanatuan, made by a team of four. I built the API service and connected its data to the pages.',
    features: [
      'Heat index per classroom, with class modes and safety steps',
      'Three-day forecast with suspension risk from live weather data',
      'Readings sent over MQTT by simulated classroom sensors',
    ],
    tech: ['Python', 'FastAPI', 'MQTT', 'JavaScript'],
    frame: 'browser',
    ratio: 1600 / 900,
    url: 'School Heat Advisory',
    src: heatImg,
    alt: 'School Heat Advisory home page showing the current heat level',
    tint: '240, 138, 48',
    actions: [{ label: 'Try the demo', href: demo('heat-advisory') }],
  },
  {
    id: 'valorant-agents',
    category: 'Mobile app',
    status: '3rd-year case study',
    title: 'Valorant Agent Explorer',
    pitch:
      'An Android app for looking up Valorant agents, made by a team of four. I built the API service and connected its data to the screens.',
    features: [
      'Search agents by name and filter them by role',
      'Agent pages with portraits, roles and abilities',
      'Live data from the public valorant-api.com',
    ],
    tech: ['Ionic', 'Angular', 'TypeScript', 'Capacitor'],
    frame: 'phone',
    src: valorantImg,
    alt: 'Valorant Agent Explorer home screen with a grid of agents',
    tint: '255, 70, 85',
    actions: [{ label: 'Open the app', href: demo('valorant') }],
  },
];

/* ── Interactive 3D (grid) ───────────────────────────────────── */
const models3d = [
  {
    id: 'neust-seal',
    featured: true,
    tag: '3D · Made in Blender',
    title: 'NEUST Seal',
    desc: 'The university seal rebuilt as a two-sided 3D medallion: a 24-tooth gear, raised lettering, and a torch, atom and brick gate in relief. It spins on its own and turns as you scroll. Drag to spin it yourself.',
    tech: ['Blender', '3D modelling', 'Three.js'],
    model: neustGLB,
    viewer: { spin: { start: -0.6, speed: 0.45, linger: 1.4, scroll: 0.0022 }, antialias: true, envIntensity: 0.6, margin: 1.15 },
    credit: 'Seal design © Nueva Ecija University of Science and Technology',
  },
  {
    id: 'cafe',
    tag: '3D · Model viewer',
    title: 'Isometric Café',
    desc: 'Interactive 3D café interior. Drag to look around the room; it sways gently when idle.',
    tech: ['Blender', 'Three.js'],
    model: cafeGLB,
    viewer: { sway: { center: 0.8, range: 0.45 } }, // open-backed room: show its open side
    credit: 'Model by LowPolyBoy · CC BY 4.0',
    link: 'https://sketchfab.com/3d-models/free-isometric-cafe-a945f20219c44e94a77cf76929368470',
  },
  {
    id: 'japan-house',
    tag: '3D · Model viewer',
    title: 'Japan House by Night',
    desc: 'Interactive 3D Japanese restaurant. Drag to see it from any side; it sways gently when idle.',
    tech: ['Blender', 'Three.js'],
    model: japanHouseGLB,
    viewer: { sway: { center: 0.05, range: 0.75 } }, // keep the shop front in view
    credit: 'Model by hervecastaing · CC BY 4.0',
    link: 'https://sketchfab.com/3d-models/japan-house-restaurant-by-night-b99d19d36f704469b30781a3d677a1e1',
  },
  {
    id: 'terrarium',
    tag: '3D · Model viewer',
    title: 'Smol Ame Terrarium',
    desc: 'Interactive 3D model viewer. Drag to spin the model; it auto-rotates when idle.',
    tech: ['Three.js', 'React Three Fiber'],
    model: terrariumGLB,
    viewer: { modelScale: 1.1, roughness: 1, metalness: 0 }, // keeps its matte look
    link: 'https://sketchfab.com/3d-models/smol-ame-in-an-upcycled-terrarium-hololiveen-490cecc249d242188fda5ad3160a4b24',
  },
];

/* ── Helpers ─────────────────────────────────────────────────── */
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(query).matches : false
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setMatches(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const CheckIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20 6 9 17l-5-5" />
  </svg>
);

function Frame({ p }) {
  const screen = <img src={p.src} alt={p.alt} loading="lazy" decoding="async" />;
  if (p.frame === 'phone') {
    return <div className="frame-phone">{screen}</div>;
  }
  if (p.frame === 'browser') {
    return (
      <div className="frame-browser" style={{ '--ar': p.ratio }}>
        <div className="frame-bar" aria-hidden="true">
          <i /><i /><i />
          <span className="frame-url">{p.url}</span>
        </div>
        {screen}
      </div>
    );
  }
  return <div className="frame-screen" style={{ '--ar': p.ratio }}>{screen}</div>;
}

/* ── Stacking card ───────────────────────────────────────────── */
const clamp01 = (v) => Math.min(1, Math.max(0, v));

function StackCard({ p, i, total, scrollY, geoRef, animate }) {
  // 0 → 1 while card j slides up from the bottom of the window into its locked spot
  const slide = (j, y) => {
    const g = geoRef.current;
    if (!g) return 0;
    return clamp01((y - g.coverStarts[j]) / (g.locks[j] - g.coverStarts[j]));
  };
  // How many later cards have covered this one (fractional while one is sliding in)
  const covered = (y) => {
    let sum = 0;
    for (let j = i + 1; j < total; j++) sum += slide(j, y);
    return sum;
  };

  // Each time a card slides over, the ones beneath step back once — then everything
  // holds still while that card is locked in.
  const scale = useTransform(scrollY, (y) => 1 - covered(y) * 0.05);
  const dim = useTransform(scrollY, (y) => covered(y) * 0.18);

  return (
    <div
      id={`project-${p.id}`}
      className="stack-item"
      style={{ '--i': i, '--tint': p.tint }}
    >
      <motion.article className="stack-card" style={animate ? { scale } : undefined}>
        <div className="sc-body">
          <div className="sc-meta">
            <span className="sc-num">
              {String(i + 1).padStart(2, '0')} <small>/ {String(total).padStart(2, '0')}</small>
            </span>
            <span className="sc-sep" aria-hidden="true" />
            <span>{p.category}</span>
            {p.status && <span className="sc-status">{p.status}</span>}
          </div>

          <h3 className="sc-title">{p.title}</h3>
          <p className="sc-pitch">{p.pitch}</p>

          <ul className="sc-features">
            {p.features.map((f) => (
              <li key={f}><CheckIcon />{f}</li>
            ))}
          </ul>

          <div className="sc-foot">
            <div className="chips">
              {p.tech.map((t) => <span className="chip" key={t}>{t}</span>)}
            </div>
            {p.actions.length > 0 && (
              <div className="sc-actions">
                {p.actions.map((a, idx) => (
                  <a
                    key={a.href}
                    href={a.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${idx === 0 ? 'btn-primary' : 'btn-ghost'} btn-sm`}
                  >
                    <span>{a.label}</span>
                    <ArrowIcon />
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="sc-media">
          <div className="sc-media-inner">
            <Frame p={p} />
          </div>
          {/* The picture opens the same link as the main button (which is the one for keyboards) */}
          {p.actions.length > 0 && (
            <a
              className="sc-media-link"
              href={p.actions[0].href}
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={-1}
              aria-hidden="true"
            />
          )}
        </div>

        {animate && <motion.div className="stack-dim" style={{ opacity: dim }} aria-hidden="true" />}
      </motion.article>
    </div>
  );
}

/* A 3D model that fails to download should only cost its own card, not the whole page */
class ModelBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() {
    if (!this.state.failed) return this.props.children;
    return <p className="mini-failed">This 3D model didn’t load. Refresh the page to try again.</p>;
  }
}

/* ── Small card ──────────────────────────────────────────────── */
function useNear(ref, distance) {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); observer.disconnect(); }
    }, { rootMargin: `${distance}px 0px` });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [ref, distance]);
  return near;
}

function MiniCard({ p, i, load3d }) {
  const body = (
    <>
      <p className="mini-tag">{p.tag}</p>
      <h4 className="mini-title">
        {p.title}
        {p.link && <span className="mini-arrow" aria-hidden="true">↗</span>}
      </h4>
      <p className="mini-desc">{p.desc}</p>
      {p.credit && <p className="mini-credit">{p.credit}</p>}
      <div className="chips">
        {p.tech.map((t) => <span className="chip" key={t}>{t}</span>)}
      </div>
    </>
  );

  return (
    <article id={`project-${p.id}`} className={`mini-card stagger-item${p.featured ? ' featured' : ''}`} style={{ '--i': i }}>
      <div className={`mini-media${p.model ? ' model' : ''}`}>
        {p.model ? (
          load3d && <ModelBoundary><Suspense fallback={null}><ModelViewer url={p.model} {...p.viewer} /></Suspense></ModelBoundary>
        ) : (
          <img src={p.src} alt={p.alt} loading="lazy" />
        )}
      </div>
      {p.link ? (
        <a className="mini-body" href={p.link} target="_blank" rel="noopener noreferrer">
          {body}
        </a>
      ) : (
        <div className="mini-body">{body}</div>
      )}
    </article>
  );
}

/* ── Section ─────────────────────────────────────────────────── */
export default function Projects() {
  const stackRef = useRef(null);
  const gridRef = useRef(null);
  const load3d = useNear(gridRef, 1800);
  const isDesktop = useMediaQuery('(min-width: 901px)');
  const reduceMotion = useReducedMotionPref();
  const animate = isDesktop && !reduceMotion;

  const { scrollY } = useScroll();

  // Measures the stack + glides into the nearest locked card when scrolling stops
  const geoRef = useStackSnap(stackRef, animate);

  return (
    <section id="projects">
      <div className="wrap">
        <SectionHeader
          index="01"
          label="Selected work"
          title="Featured projects"
          accent={['projects']}
          desc="Web, mobile and game projects I've designed and built, from a live gym platform to a horror game on itch.io."
          sprite={witchyGif}
        />

        <div className="stack" ref={stackRef} style={{ '--n': flagship.length }}>
          {flagship.map((p, i) => (
            <StackCard
              key={p.id}
              p={p}
              i={i}
              total={flagship.length}
              scrollY={scrollY}
              geoRef={geoRef}
              animate={animate}
            />
          ))}
        </div>

        <div className="more stagger">
          <div className="more-head">
            <div>
              <h3 className="more-title">Interactive 3D</h3>
              <p className="more-desc">
                3D models prepared in Blender and shown live on the page. The same approach works
                for product previews, room tours and game assets.
              </p>
            </div>
            <span className="more-sub">Blender → Three.js</span>
          </div>
          <div className="more-grid" ref={gridRef}>
            {models3d.map((p, i) => <MiniCard key={p.id} p={p} i={i} load3d={load3d} />)}
          </div>
        </div>
      </div>
    </section>
  );
}

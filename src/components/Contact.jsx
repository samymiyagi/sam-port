import { useEffect, useRef, useState } from 'react';
import SectionHeader from './SectionHeader';
import idleGif from '../assets/idle1.gif';

const EMAIL = 'jackspedicyteam@gmail.com';

const socials = [
  {
    href: 'https://github.com/samymiyagi',
    label: 'GitHub',
    value: '@samymiyagi',
    icon: (
      <svg width="17" height="17" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z"/>
      </svg>
    ),
  },
  {
    href: 'https://www.facebook.com/profile.php?id=100009681768076',
    label: 'Facebook',
    value: 'Samuel Salvatierra',
    icon: (
      <svg width="17" height="17" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073Z"/>
      </svg>
    ),
  },
  {
    href: `mailto:${EMAIL}`,
    label: 'Email',
    value: 'Write me directly',
    icon: (
      <svg width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" viewBox="0 0 24 24" aria-hidden="true">
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-10 7L2 7" />
      </svg>
    ),
  },
];

const Arrow = () => (
  <svg className="social-arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

function CopyButton() {
  const [copied, setCopied] = useState(false);
  const [swapping, setSwapping] = useState(false);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      return;
    }
    // brief blur while the label swaps, so the two states blend instead of popping
    setSwapping(true);
    timers.current.push(setTimeout(() => { setCopied(true); setSwapping(false); }, 120));
    timers.current.push(setTimeout(() => setSwapping(true), 1800));
    timers.current.push(setTimeout(() => { setCopied(false); setSwapping(false); }, 1920));
  };

  return (
    <button type="button" className={`copy-btn${copied ? ' copied' : ''}`} onClick={copy} aria-live="polite">
      <span className="copy-label" style={swapping ? { opacity: 0, filter: 'blur(2px)' } : undefined}>
        {copied ? (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
            Copied
          </>
        ) : (
          <>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></svg>
            Copy
          </>
        )}
      </span>
    </button>
  );
}

export default function Contact() {
  return (
    <section id="contact">
      <div className="wrap">
        <SectionHeader
          index="04"
          label="Get in touch"
          title="Let's build something."
          accent={['something.']}
          sprite={idleGif}
        />

        <div className="contact-card reveal">
          <div>
            <p className="contact-blurb">
              I&apos;m a student open to collaboration, projects, and opportunities. Whether you
              want to build something together or just say hi, my inbox is open.
            </p>

            <p className="email-label">Email me at</p>
            <div className="email-row">
              <a className="email-big" href={`mailto:${EMAIL}`}>{EMAIL}</a>
              <CopyButton />
            </div>
          </div>

          <div className="socials">
            {socials.map((s) => (
              <a
                key={s.label}
                className="social"
                href={s.href}
                target={s.href.startsWith('http') ? '_blank' : undefined}
                rel={s.href.startsWith('http') ? 'noopener noreferrer' : undefined}
              >
                <span className="social-icon">{s.icon}</span>
                <span className="social-text">
                  <strong>{s.label}</strong>
                  <span>{s.value}</span>
                </span>
                <Arrow />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

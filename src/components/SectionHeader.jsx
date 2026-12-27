/**
 * Big numbered section opener.
 * Words slide up from a mask when the header scrolls into view
 * (the .visible class is added by useScrollReveal).
 *
 * accent: words in `title` to paint with the brand gradient.
 */
export default function SectionHeader({ index, label, title, accent = [], desc, sprite }) {
  const words = title.split(' ');

  return (
    <header className="sh">
      {sprite && <img className="sh-sprite" src={sprite} alt="" aria-hidden="true" />}

      <div className="sh-top">
        <span className="sh-index">{index}</span>
        <span>{label}</span>
        <span className="sh-line" aria-hidden="true" />
      </div>

      <div className="sh-row">
        <h2 className="sh-title" aria-label={title}>
          {words.map((word, i) => (
            <span key={i}>
              <span
                className={`w${accent.includes(word) ? ' grad' : ''}`}
                style={{ '--wi': i }}
                aria-hidden="true"
              >
                <span>{word}</span>
              </span>
              {i < words.length - 1 && ' '}
            </span>
          ))}
        </h2>
        {desc && <p className="sh-desc">{desc}</p>}
      </div>
    </header>
  );
}

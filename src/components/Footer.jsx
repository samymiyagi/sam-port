export default function Footer() {
  return (
    <footer>
      <div className="footer-inner">
        <span>© {new Date().getFullYear()} Samuel Salvatierra</span>
        <span>
          Designed &amp; built by Sam · <a href="https://github.com/samymiyagi" target="_blank" rel="noopener noreferrer">GitHub</a>
        </span>
      </div>
    </footer>
  );
}

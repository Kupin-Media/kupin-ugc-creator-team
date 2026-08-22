import { legalLinks, support } from "./site";

/** Подвал, общий для лендинга и юридических страниц. */
export default function SiteFooter() {
  return <footer className="footer">
    <div className="shell footer-grid">
      <div className="brand">KUPIN<span>MEDIA</span></div>
      <p>UGC Creator Team<br/>Обучение · практика · команда</p>
      <div><a href={support} target="_blank" rel="noreferrer">Поддержка ↗</a><span>© 2026</span></div>
    </div>
    <div className="shell footer-legal">
      {legalLinks.map(l => <a key={l.href} href={l.href}>{l.label}</a>)}
    </div>
  </footer>;
}

/* eslint-disable @next/next/no-html-link-for-pages --
   Намеренно обычные <a>, а не next/link. Сайт публикуется статическим
   снимком на GitHub Pages: клиентская навигация next/link догружала бы
   RSC-payload по адресам, которых в снимке нет. Полная перезагрузка
   страницы работает и на статике, и на воркере. */
import SiteFooter from "./SiteFooter";
import { legalDocs, type LegalBlock } from "./legal-content";

function Block({ b }: { b: LegalBlock }) {
  switch (b.t) {
    case "section":
      return <h2 className="legal-section">{b.text}</h2>;
    case "h2":
      return <h3>{b.text}</h3>;
    case "ul":
      return <ul>{b.items.map((it, i) => <li key={i}>{it}</li>)}</ul>;
    case "table": {
      const [head, ...rows] = b.rows;
      return <div className="legal-table-wrap">
        <table>
          <thead><tr>{head.map((c, i) => <th key={i}>{c}</th>)}</tr></thead>
          <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>;
    }
    default:
      return <p>{b.text}</p>;
  }
}

export default function LegalDoc({ slug }: { slug: string }) {
  const doc = legalDocs[slug];
  if (!doc) return null;

  return <main className="legal">
    <nav className="nav shell">
      <a className="brand" href="/">KUPIN<span>MEDIA</span></a>
      <div className="nav-links">
        <a href="/#program">Программа</a>
        <a className="nav-pill" href="/">На главную ↗</a>
      </div>
    </nav>

    <article className="shell legal-body">
      <div className="legal-head">
        <div className="section-no">ЮРИДИЧЕСКИЕ ДОКУМЕНТЫ</div>
        <h1>{doc.title}</h1>
        {doc.subtitle ? <p className="legal-sub">{doc.subtitle}</p> : null}
        {doc.meta ? <p className="legal-meta">{doc.meta}</p> : null}
      </div>
      <div className="legal-text">
        {doc.blocks.map((b, i) => <Block key={i} b={b} />)}
      </div>
    </article>

    <SiteFooter />
  </main>;
}

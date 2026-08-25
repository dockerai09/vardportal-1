import { Link, useParams } from 'react-router-dom';
import { articleBySlug, articlesByCategory, categoryBySlug } from '../data/content';
import { Crumbs, formatDate } from '../components/Bits';

export default function ArticlePage() {
  const { slug = '' } = useParams();
  const article = articleBySlug(slug);

  if (!article) {
    return (
      <div className="page wrap">
        <h1>Artikeln hittades inte</h1>
        <Link to="/">Till startsidan</Link>
      </div>
    );
  }

  const category = categoryBySlug(article.category);
  const related = articlesByCategory(article.category).filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <>
      <Crumbs
        trail={[
          { label: 'Start', to: '/' },
          { label: category?.title ?? 'Artiklar', to: `/kategori/${article.category}` },
          { label: article.title },
        ]}
      />
      <article className="page">
        <div className="wrap" style={{ maxWidth: 760 }}>
          <h1>{article.title}</h1>
          <p style={{ fontSize: '1.2rem', color: 'var(--c-ink-2)', fontWeight: 500 }}>{article.lead}</p>
          {article.body.map((p) => (
            <p key={p.slice(0, 24)}>{p}</p>
          ))}

          <div className="notice" style={{ marginTop: 28 }}>
            <strong>Kontakta vården</strong>
            <p style={{ margin: '6px 0 0' }}>
              Ring 1177 för sjukvårdsrådgivning dygnet runt, eller <Link to="/hitta-vard">hitta en mottagning</Link>.
              Vid livshotande tillstånd, ring 112.
            </p>
          </div>

          <p className="hint" style={{ marginTop: 24 }}>Senast uppdaterad {formatDate(article.updated)}</p>

          {related.length > 0 && (
            <>
              <hr className="divider" />
              <h2>Läs också</h2>
              <ul>
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link to={`/artikel/${r.slug}`}>{r.title}</Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </article>
    </>
  );
}

import { Link, useSearchParams } from 'react-router-dom';
import { articles, categories } from '../data/content';
import { facilities } from '../data/facilities';
import { Crumbs } from '../components/Bits';

export default function SearchPage() {
  const [params] = useSearchParams();
  const q = (params.get('q') ?? '').trim().toLowerCase();

  const hits = q
    ? articles.filter((a) =>
        [a.title, a.lead, ...a.body].join(' ').toLowerCase().includes(q),
      )
    : [];
  const facilityHits = q ? facilities.filter((f) => `${f.name} ${f.type} ${f.municipality}`.toLowerCase().includes(q)) : [];

  return (
    <>
      <Crumbs trail={[{ label: 'Start', to: '/' }, { label: 'Sökresultat' }]} />
      <div className="page">
        <div className="wrap" style={{ maxWidth: 820 }}>
          <h1>Sökresultat</h1>
          {q ? (
            <p>
              {hits.length + facilityHits.length} träffar för <strong>”{params.get('q')}”</strong>
            </p>
          ) : (
            <p>Skriv ett sökord i fältet ovan.</p>
          )}

          {hits.length > 0 && (
            <>
              <h2 style={{ marginTop: 28 }}>Artiklar</h2>
              <ul className="stack" style={{ listStyle: 'none', padding: 0 }}>
                {hits.map((a) => (
                  <li key={a.slug} className="card">
                    <div className="card__kicker">
                      {categories.find((c) => c.slug === a.category)?.title}
                    </div>
                    <h3 style={{ marginBottom: 4 }}>
                      <Link to={`/artikel/${a.slug}`}>{a.title}</Link>
                    </h3>
                    <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>{a.lead}</p>
                  </li>
                ))}
              </ul>
            </>
          )}

          {facilityHits.length > 0 && (
            <>
              <h2 style={{ marginTop: 28 }}>Mottagningar</h2>
              <ul className="stack" style={{ listStyle: 'none', padding: 0 }}>
                {facilityHits.map((f) => (
                  <li key={f.id} className="card">
                    <div className="card__kicker">{f.type}</div>
                    <h3 style={{ marginBottom: 4 }}>{f.name}</h3>
                    <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>
                      {f.address}, {f.municipality} · {f.phone}
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}

          {q && hits.length === 0 && facilityHits.length === 0 && (
            <div className="notice" style={{ marginTop: 20 }}>
              Inga träffar. Prova ett annat sökord, till exempel <em>feber</em>, <em>sol</em> eller <em>journal</em>.
            </div>
          )}
        </div>
      </div>
    </>
  );
}

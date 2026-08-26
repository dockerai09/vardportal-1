import { Link } from 'react-router-dom';
import { articles, categories } from '../data/content';
import { ArticleCard } from '../components/Bits';

export default function Home() {
  const featured = articles.filter((a) => a.featured);
  const rest = articles.filter((a) => !a.featured).slice(0, 6);

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Glad sommar alla stockholmare – vården har öppet som vanligt</h1>
          <p>
            Ring 1177 för sjukvårdsrådgivning dygnet runt. Vid livshotande tillstånd, ring 112.
          </p>
          <div className="hero__links">
            <Link to="/artikel/varden-i-sommar">Vården i sommar</Link>
            <Link to="/artikel/sa-skyddar-du-dig-mot-solen">Så skyddar du dig mot solen</Link>
            <Link to="/hitta-vard">Hitta vård nära dig</Link>
            <Link to="/symtomguide">Symtomguiden – vad ska jag göra?</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section__head">
            <h2>Aktuella artiklar</h2>
            <Link to="/kategori/sjukdomar-besvar">Se fler artiklar</Link>
          </div>
          <div className="grid grid--3">
            {featured.map((a) => (
              <ArticleCard key={a.slug} article={a} kicker={a.region ?? 'Aktuellt'} />
            ))}
          </div>
        </div>
      </section>

      <section className="section page--sunken">
        <div className="wrap">
          <div className="section__head">
            <h2>Vad vill du läsa om?</h2>
          </div>
          <div className="grid grid--3">
            {categories.map((c) => (
              <Link key={c.slug} className="card card--link" to={`/kategori/${c.slug}`}>
                <div style={{ fontSize: '1.8rem', lineHeight: 1, marginBottom: 8 }} aria-hidden="true">
                  {c.icon}
                </div>
                <h3>{c.title}</h3>
                <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>{c.intro}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="grid grid--2">
            <div className="card" style={{ background: 'var(--c-primary-tint)', borderColor: '#eccdd5' }}>
              <div className="card__kicker">E-tjänster</div>
              <h3>Logga in och sköt dina vårdärenden</h3>
              <p>Läs din journal, förnya recept, boka om tider och kontakta mottagningen.</p>
              <Link className="btn btn--primary btn--sm" to="/logga-in">
                Logga in
              </Link>
            </div>
            <div className="card" style={{ background: '#eef2f8', borderColor: '#cfd8e8' }}>
              <div className="card__kicker">För vårdpersonal</div>
              <h3>Journalautomatisering för omvårdnadspersonal</h3>
              <p>Diktera besöket i fritext – systemet strukturerar anteckningen enligt sökord och föreslår KVÅ-koder.</p>
              <Link className="btn btn--ghost btn--sm" to="/for-vardpersonal">
                Läs mer
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="section page--sunken">
        <div className="wrap">
          <div className="section__head">
            <h2>Mer att läsa</h2>
          </div>
          <div className="grid grid--3">
            {rest.map((a) => (
              <ArticleCard key={a.slug} article={a} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

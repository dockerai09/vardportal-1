import { Link, useParams } from 'react-router-dom';
import { articlesByCategory, categories, categoryBySlug } from '../data/content';
import { ArticleCard, Crumbs } from '../components/Bits';

export default function CategoryPage() {
  const { slug = '' } = useParams();
  const category = categoryBySlug(slug);
  const list = articlesByCategory(slug);

  if (!category) {
    return (
      <div className="page wrap">
        <h1>Kategorin hittades inte</h1>
        <Link to="/">Till startsidan</Link>
      </div>
    );
  }

  return (
    <>
      <Crumbs trail={[{ label: 'Start', to: '/' }, { label: category.title }]} />
      <div className="page">
        <div className="wrap">
          <div className="grid grid--sidebar">
            <nav aria-label="Kategorier">
              <h2 style={{ fontSize: '.8rem', textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--c-muted)' }}>
                Kategorier
              </h2>
              <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                {categories.map((c) => (
                  <li key={c.slug} style={{ marginBottom: 6 }}>
                    <Link
                      to={`/kategori/${c.slug}`}
                      style={{
                        textDecoration: c.slug === slug ? 'none' : undefined,
                        fontWeight: c.slug === slug ? 700 : 400,
                      }}
                    >
                      {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <h1>{category.title}</h1>
              <p style={{ fontSize: '1.1rem', color: 'var(--c-ink-2)', maxWidth: '62ch' }}>{category.intro}</p>
              <hr className="divider" />
              {list.length === 0 ? (
                <p>Inga artiklar publicerade i den här kategorin ännu.</p>
              ) : (
                <div className="grid grid--2">
                  {list.map((a) => (
                    <ArticleCard key={a.slug} article={a} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

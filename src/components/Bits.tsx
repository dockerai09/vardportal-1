import { Link } from 'react-router-dom';
import type { Article, NoteStatus } from '../types';

export function Crumbs({ trail }: { trail: Array<{ label: string; to?: string }> }) {
  return (
    <nav className="crumbs" aria-label="Brödsmulor">
      <div className="wrap">
        {trail.map((c, i) => (
          <span key={c.label}>
            {i > 0 && <span aria-hidden="true">›</span>}
            {c.to ? <Link to={c.to}>{c.label}</Link> : <span style={{ margin: 0 }}>{c.label}</span>}
          </span>
        ))}
      </div>
    </nav>
  );
}

export function ArticleCard({ article, kicker }: { article: Article; kicker?: string }) {
  return (
    <Link className="card card--link" to={`/artikel/${article.slug}`}>
      {kicker && <div className="card__kicker">{kicker}</div>}
      <h3>{article.title}</h3>
      <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>{article.lead}</p>
    </Link>
  );
}

const STATUS_LABEL: Record<NoteStatus, string> = {
  draft: 'Utkast',
  review: 'Granskas',
  signed: 'Signerad',
};

export function StatusBadge({ status }: { status: NoteStatus }) {
  return <span className={`badge badge--${status}`}>{STATUS_LABEL[status]}</span>;
}

export function Confidence({ value }: { value: number }) {
  const pct = Math.round(value * 100);
  const color = value >= 0.75 ? 'var(--c-ok)' : value >= 0.6 ? '#8a5a00' : 'var(--c-primary-dark)';
  return (
    <span title={`Träffsäkerhet ${pct} %`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '.8rem', color, fontWeight: 700 }}>
      <span aria-hidden="true" style={{ width: 46, height: 6, background: 'var(--c-bg-alt)', borderRadius: 3, overflow: 'hidden', display: 'inline-block' }}>
        <span style={{ display: 'block', width: `${pct}%`, height: '100%', background: color }} />
      </span>
      {pct} %
    </span>
  );
}

export function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' });
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('sv-SE', { year: 'numeric', month: 'long', day: 'numeric' });
}

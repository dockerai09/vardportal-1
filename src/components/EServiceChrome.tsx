import { NavLink, Link, useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../services/auth';

/* The e-tjänster area runs its own bar and tab row, the way 1177 switches from
 * the public site into Mina vårdkontakter. It sits under the site header rather
 * than replacing it, so the way back out is never lost. */

const TABS = [
  { to: '/e-tjanster', label: 'Start', end: true },
  { to: '/e-tjanster/inkorg', label: 'Inkorg' },
  { to: '/e-tjanster/bokade-tider', label: 'Bokade tider' },
  { to: '/e-tjanster/journalen', label: 'Journalen' },
  { to: '/e-tjanster/provhantering', label: 'Egen provhantering' },
  { to: '/e-tjanster/stod-behandling', label: 'Stöd och behandling' },
  { to: '/e-tjanster/intyg', label: 'Intyg' },
  { to: '/e-tjanster/ovriga-tjanster', label: 'Övriga tjänster' },
];

export function EServiceChrome({ children }: { children: ReactNode }) {
  const { patient, signOut } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="mvk">
      <div className="mvk__bar">
        <div className="wrap">
          <Link to="/e-tjanster" className="mvk__mark" aria-label="1177 e-tjänster">
            1177
          </Link>
          <span className="spacer" />
          <div className="mvk__user">
            <span className="mvk__avatar" aria-hidden="true">☺</span>
            <div>
              <strong>{patient?.name ?? 'Inte inloggad'}</strong>
              <div className="mvk__userlinks">
                <Link to="/e-tjanster/installningar">Inställningar</Link>
                <span aria-hidden="true">|</span>
                <button
                  type="button"
                  onClick={() => {
                    signOut();
                    navigate('/');
                  }}
                >
                  Logga ut
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <nav className="mvk__nav" aria-label="E-tjänster">
        <div className="wrap">
          <ul>
            {TABS.map((t) => (
              <li key={t.to}>
                <NavLink to={t.to} end={t.end} className={({ isActive }) => (isActive ? 'is-active' : '')}>
                  {t.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      {children}
    </div>
  );
}

/** "Du är här: Start / Journalen / …" — the trail 1177 prints inside e-tjänster. */
export function MvkCrumbs({ trail }: { trail: Array<{ label: string; to?: string }> }) {
  return (
    <nav className="mvk__crumbs" aria-label="Brödsmulor">
      <span>Du är här:</span>
      {trail.map((c, i) => (
        <span key={c.label}>
          {i > 0 && <span aria-hidden="true">/</span>}
          {c.to ? <Link to={c.to}>{c.label}</Link> : <span>{c.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/** A panel of links, the unit the e-tjänster start page is built from. */
export function ServicePanel({
  title,
  children,
  info = true,
}: {
  title: string;
  children: ReactNode;
  info?: boolean;
}) {
  return (
    <section className="spanel">
      <h2>
        {title}
        {info && (
          <span className="spanel__info" aria-hidden="true" title="Om tjänsten">
            i
          </span>
        )}
      </h2>
      <div className="spanel__body">{children}</div>
    </section>
  );
}

export function ServiceLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link className="slink" to={to}>
      <span className="slink__chev" aria-hidden="true">›</span>
      <span>{children}</span>
    </Link>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../services/auth';
import { caretakerById, patientById, useNotes } from '../../services/noteStore';
import { Crumbs, StatusBadge, formatDateTime } from '../../components/Bits';
import { templateById, templatesFor } from '../../data/templates';
import type { NoteStatus } from '../../types';

const FILTERS: Array<{ value: NoteStatus | 'all'; label: string }> = [
  { value: 'all', label: 'Alla' },
  { value: 'draft', label: 'Utkast' },
  { value: 'review', label: 'Granskas' },
  { value: 'signed', label: 'Signerade' },
];

function Intro() {
  return (
    <div className="page">
      <div className="wrap" style={{ maxWidth: 1040 }}>
        <div className="section__head">
          <div>
            <div className="card__kicker">Wireframe · vårdpersonal</div>
            <h1 style={{ marginBottom: 6 }}>Journalautomatisering</h1>
            <p style={{ fontSize: '1.1rem', color: 'var(--c-ink-2)', maxWidth: 720, margin: 0 }}>
              Ett sammanhållet arbetsflöde från samtal till signerad journalanteckning.
            </p>
          </div>
          <Link className="btn btn--primary" to="/logga-in">Logga in</Link>
        </div>

        <div className="grid grid--3" style={{ marginTop: 28 }}>
          {[
            { h: '1 · Samtala', p: 'Live-diktering fångar repliker medan besöket pågår.', link: 'Starta samtal', to: '/for-vardpersonal/samtal' },
            { h: '2 · Granska', p: 'Samtal eller fritext blir ett utkast med mallens sökord.', link: 'Skapa anteckning', to: '/for-vardpersonal/ny' },
            { h: '3 · Signera', p: 'Obligatoriska fält, koder och ändringar kontrolleras före signering.', link: 'Se inloggning', to: '/logga-in' },
          ].map((step) => (
            <div key={step.h} className="card">
              <h3>{step.h}</h3>
              <p style={{ color: 'var(--c-ink-2)' }}>{step.p}</p>
              <Link to={step.to}>{step.link} →</Link>
            </div>
          ))}
        </div>

        <div style={{ marginTop: 34 }}>
          <div className="section__head">
            <h2 style={{ margin: 0 }}>Alla funktioner i samma vy</h2>
            <span className="hint">Exklusivt arbetsflöde för vårdpersonal</span>
          </div>
          <div className="grid grid--3">
            {[
              ['Live-samtal', 'Automatisk transkribering, tidslinje och talaridentifiering.'],
              ['Talarväxling', 'Korrigera patient, vårdgivare eller annan talare direkt i utskriften.'],
              ['Återuppta session', 'Pågående samtal sparas lokalt och kan återställas efter avbrott.'],
              ['Yrkesmallar', 'Egna sökord för omvårdnad och läkare med rätt struktur från start.'],
              ['Strukturering', 'Fritext och samtal fördelas automatiskt på relevanta sökord.'],
              ['Kodförslag', 'KVÅ-, ICD- och ATC-förslag med träffsäkerhet och manuell bekräftelse.'],
              ['Kvalitetskontroll', 'Tomma obligatoriska fält och osäkra uppgifter flaggas före signering.'],
              ['Förhandsgranskning', 'Visa anteckningen som den kommer att se ut i journalen.'],
              ['Händelselogg', 'Ändringar, status och signering lämnar en spårbar audit trail.'],
            ].map(([title, description]) => (
              <div key={title} className="card" style={{ minHeight: 132 }}>
                <h3 style={{ fontSize: '1rem' }}>{title}</h3>
                <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>{description}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ marginTop: 34, background: 'var(--c-bg-sunken)' }}>
          <div className="card__kicker">Roller och åtkomst</div>
          <div className="grid grid--3">
            <div><strong>Omvårdnad</strong><p style={{ margin: '4px 0 0', color: 'var(--c-ink-2)' }}>Åtgärder per insatstyp och uppföljning.</p></div>
            <div><strong>Läkare</strong><p style={{ margin: '4px 0 0', color: 'var(--c-ink-2)' }}>Status per organsystem, diagnos och ordination.</p></div>
            <div><strong>Skyddad åtkomst</strong><p style={{ margin: '4px 0 0', color: 'var(--c-ink-2)' }}>SITHS-kort eller BankID krävs för journalerna.</p></div>
          </div>
          <Link className="btn btn--primary btn--sm" style={{ marginTop: 20 }} to="/logga-in">Logga in för att börja</Link>
        </div>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { notes, reset } = useNotes();
  const [filter, setFilter] = useState<NoteStatus | 'all'>('all');

  const visible = useMemo(
    () => (filter === 'all' ? notes : notes.filter((n) => n.status === filter)),
    [notes, filter],
  );

  const mallar = user ? templatesFor(user.profession).length : 0;

  const stats = useMemo(
    () => ({
      total: notes.length,
      draft: notes.filter((n) => n.status === 'draft').length,
      review: notes.filter((n) => n.status === 'review').length,
      signed: notes.filter((n) => n.status === 'signed').length,
    }),
    [notes],
  );

  if (!user) {
    return (
      <>
        <Crumbs trail={[{ label: 'Start', to: '/' }, { label: 'För vårdpersonal' }]} />
        <Intro />
      </>
    );
  }

  return (
    <>
      <Crumbs trail={[{ label: 'Start', to: '/' }, { label: 'För vårdpersonal' }]} />
      <div className="page">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h1 style={{ marginBottom: 4 }}>Journalautomatisering</h1>
              <p className="hint" style={{ margin: 0 }}>
                {user.name} · {user.role} · {user.department} · {mallar} tillgängliga mallar
              </p>
            </div>
            <div className="row" style={{ gap: 10 }}>
              <Link className="btn btn--primary" to="/for-vardpersonal/samtal">
                ● Starta samtal
              </Link>
              <Link className="btn btn--ghost" to="/for-vardpersonal/ny">
                + Ny anteckning
              </Link>
            </div>
          </div>

          <div className="card stat" style={{ marginBottom: 24 }}>
            <div><b>{stats.total}</b><span>Anteckningar totalt</span></div>
            <div><b>{stats.draft}</b><span>Utkast</span></div>
            <div><b>{stats.review}</b><span>Väntar på granskning</span></div>
            <div><b>{stats.signed}</b><span>Signerade</span></div>
          </div>

          <div className="row" style={{ marginBottom: 12 }}>
            {FILTERS.map((f) => (
              <button
                key={f.value}
                type="button"
                className={`btn btn--sm ${filter === f.value ? 'btn--primary' : 'btn--quiet'}`}
                onClick={() => setFilter(f.value)}
              >
                {f.label}
              </button>
            ))}
            <span className="spacer" />
            <button type="button" className="btn btn--quiet btn--sm" onClick={reset}>
              Återställ demodata
            </button>
          </div>

          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table className="data">
              <thead>
                <tr>
                  <th>Skapad</th>
                  <th>Person</th>
                  <th>Mall</th>
                  <th>Författare</th>
                  <th>Källa</th>
                  <th>Koder</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((n) => (
                  <tr key={n.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>{formatDateTime(n.createdAt)}</td>
                    <td>{patientById(n.patientId)?.name ?? '—'}</td>
                    <td>{templateById(n.templateId).label}</td>
                    <td>{caretakerById(n.caretakerId)?.name ?? '—'}</td>
                    <td>
                      {n.utterances?.length ? (
                        <span className="badge badge--code">Samtal</span>
                      ) : (
                        <span className="hint" style={{ margin: 0 }}>Diktering</span>
                      )}
                    </td>
                    <td>{n.codes.filter((c) => c.accepted).length} av {n.codes.length}</td>
                    <td><StatusBadge status={n.status} /></td>
                    <td><Link to={`/for-vardpersonal/anteckning/${n.id}`}>Öppna</Link></td>
                  </tr>
                ))}
                {visible.length === 0 && (
                  <tr>
                    <td colSpan={8} style={{ color: 'var(--c-muted)' }}>Inga anteckningar med det filtret.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

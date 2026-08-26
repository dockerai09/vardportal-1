import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';
import type { LabPanel, LabValue } from '../types';

/* Egen provhantering, modelled on Denmark's sundhed.dk: lab results are
 * released to the patient at the same time as to the clinician, with the
 * reference interval printed next to each value so a number means something
 * without a phone call. Out-of-range values are flagged, not hidden. */

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

const isOut = (v: LabValue) => v.value < v.refLo || v.value > v.refHi;

/** Marker position on the range track. The reference interval occupies the
 *  middle 70% so out-of-range values land visibly in the tinted edges. */
function dotPosition(v: LabValue): number {
  const span = v.refHi - v.refLo || 1;
  const rel = (v.value - v.refLo) / span; // 0..1 inside the interval
  return Math.max(4, Math.min(96, 15 + rel * 70));
}

function PanelCard({ panel }: { panel: LabPanel }) {
  const flagged = panel.values.filter(isOut);
  return (
    <article className="card" style={{ marginBottom: 14 }}>
      <div className="row" style={{ alignItems: 'baseline', gap: 10 }}>
        <h3 style={{ margin: 0 }}>{panel.name}</h3>
        {panel.status === 'awaiting' ? (
          <span className="badge badge--muted">Svar väntas</span>
        ) : flagged.length > 0 ? (
          <span className="badge badge--warn">
            {flagged.length} {flagged.length === 1 ? 'värde' : 'värden'} utanför referens
          </span>
        ) : (
          <span className="badge badge--good">Alla värden inom referens</span>
        )}
      </div>
      <p className="hrow__meta" style={{ marginTop: 4 }}>
        Provtaget {fmtWhen(panel.takenAt)} · Beställt av {panel.orderedBy}
      </p>

      {panel.status === 'awaiting' ? (
        <p style={{ color: 'var(--c-ink-2)', marginBottom: 0 }}>
          Provet är registrerat och analyseras. Svaret visas här så snart det är klart – du ser det
          samtidigt som din vårdgivare.
        </p>
      ) : (
        <>
          <table className="labtable">
            <thead>
              <tr>
                <th>Analys</th>
                <th>Värde</th>
                <th>Referens</th>
                <th aria-label="Läge inom referensintervallet" />
              </tr>
            </thead>
            <tbody>
              {panel.values.map((v) => (
                <tr key={v.analyte}>
                  <td>{v.analyte}</td>
                  <td className={isOut(v) ? 'is-out' : ''}>
                    {v.value} {v.unit}
                    {isOut(v) && (v.value > v.refHi ? ' ↑' : ' ↓')}
                  </td>
                  <td>
                    {v.refLo}–{v.refHi} {v.unit}
                  </td>
                  <td>
                    <div className="labrange" aria-hidden="true">
                      <span
                        className={`labrange__dot${isOut(v) ? ' labrange__dot--out' : ''}`}
                        style={{ left: `${dotPosition(v)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {panel.comment && (
            <div className="notice" style={{ marginTop: 12 }}>
              <strong>Kommentar från {panel.orderedBy}</strong>
              <p style={{ margin: '6px 0 0' }}>{panel.comment}</p>
            </div>
          )}
        </>
      )}
    </article>
  );
}

export default function LabResults() {
  const { patient, user } = useAuth();
  const { labPanels } = useHealth();

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = labPanels
    .filter((p) => p.patientId === patient.id)
    .sort((a, b) => b.takenAt.localeCompare(a.takenAt));

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Egen provhantering' }]} />
          <h1 className="jtitle">Egen provhantering</h1>
          <p className="jlead" style={{ maxWidth: 640 }}>
            Dina provsvar visas här direkt när laboratoriet är klart, samtidigt som de når din
            vårdgivare. Referensintervallet står bredvid varje värde – värden utanför intervallet
            markeras, men behöver inte betyda att något är fel.
          </p>

          {mine.length === 0 ? (
            <p className="spanel__note">Det finns inga provsvar registrerade för dig.</p>
          ) : (
            mine.map((p) => <PanelCard key={p.id} panel={p} />)
          )}

          <div className="notice notice--warn" style={{ maxWidth: 640 }}>
            <strong>Undrar du över ett svar?</strong>
            <p style={{ margin: '6px 0 0' }}>
              Din vårdgivare kommenterar avvikande svar här eller kontaktar dig. Du kan alltid
              ställa en fråga via Inkorgen.
            </p>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

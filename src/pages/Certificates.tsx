import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';

/* Intyg – the vaccination record shown the way the NHS App shows it, plus a
 * certificate card in the style of the EU Digital Covid Certificate: the
 * fields a border check or an employer actually reads, printable as-is. */

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Certificates() {
  const { patient, user } = useAuth();
  const { vaccinations } = useHealth();

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = vaccinations
    .filter((v) => v.patientId === patient.id)
    .sort((a, b) => b.date.localeCompare(a.date));
  const covid = mine.filter((v) => v.disease === 'Covid-19');

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Intyg' }]} />
          <h1 className="jtitle">Intyg och vaccinationer</h1>
          <p className="jlead" style={{ maxWidth: 640 }}>
            Här ser du dina registrerade vaccinationer och kan visa upp eller skriva ut ett
            vaccinationsbevis.
          </p>

          <div className="grid grid--sidebar" style={{ alignItems: 'start' }}>
            <div>
              <h2>Dina vaccinationer</h2>
              {mine.length === 0 && (
                <p className="spanel__note">Det finns inga vaccinationer registrerade för dig.</p>
              )}
              {mine.map((v) => (
                <article className="hrow" key={v.id}>
                  <div className="hrow__main">
                    <h3>{v.disease}</h3>
                    <p className="hrow__dose">
                      {v.vaccine} · {v.dose}
                    </p>
                    <p className="hrow__meta">
                      {fmtDate(v.date)} · {v.site}
                    </p>
                  </div>
                  <div className="hrow__side">
                    <span className="badge badge--good">Registrerad</span>
                  </div>
                </article>
              ))}
            </div>

            <aside>
              {covid.length > 0 && (
                <section className="vaxcert">
                  <div className="vaxcert__head">
                    <strong>Vaccinationsbevis</strong>
                    <span className="vaxcert__eu">EU · SE</span>
                  </div>
                  <dl>
                    <dt>Namn</dt>
                    <dd>{patient.name}</dd>
                    <dt>Personnummer</dt>
                    <dd>{patient.personnummer}</dd>
                    <dt>Sjukdom</dt>
                    <dd>Covid-19</dd>
                    <dt>Senaste dos</dt>
                    <dd>
                      {covid[0].dose}, {fmtDate(covid[0].date)}
                    </dd>
                    <dt>Vaccin</dt>
                    <dd>{covid[0].vaccine}</dd>
                    <dt>Utfärdare</dt>
                    <dd>E-hälsomyndigheten</dd>
                  </dl>
                  <button
                    className="btn btn--ghost btn--sm"
                    type="button"
                    style={{ marginTop: 14 }}
                    onClick={() => window.print()}
                  >
                    Skriv ut beviset
                  </button>
                </section>
              )}

              <section className="notice" style={{ marginTop: 14 }}>
                <strong>Andra intyg</strong>
                <p style={{ margin: '6px 0 0' }}>
                  Läkarintyg för sjukskrivning och körkort beställer du via din mottagning i
                  Inkorgen.
                </p>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

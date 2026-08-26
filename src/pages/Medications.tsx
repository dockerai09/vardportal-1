import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';
import { pharmacies } from '../data/health';
import type { Medication } from '../types';

/* Läkemedel, modelled on the NHS App's repeat prescriptions: the list shows
 * what is prescribed, "förnya" sends an order that stays visibly pending
 * until the prescriber acts, and the patient nominates the pharmacy that
 * should dispense. Sweden's recept are electronic already; what the NHS flow
 * adds is the order-status loop and the pharmacy nomination. */

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric' });

function statusBadge(m: Medication) {
  if (m.status === 'renewal-requested') return <span className="badge badge--warn">Förnyelse begärd</span>;
  if (m.status === 'expired') return <span className="badge badge--muted">Utgånget</span>;
  if (m.refillsLeft === 0) return <span className="badge badge--warn">Inga uttag kvar</span>;
  return <span className="badge badge--good">{m.refillsLeft} uttag kvar</span>;
}

export default function Medications() {
  const { patient, user } = useAuth();
  const { medications, pharmacyByPatient, requestRenewal, setPharmacy } = useHealth();

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = medications.filter((m) => m.patientId === patient.id);
  const current = mine.filter((m) => m.status !== 'expired');
  const expired = mine.filter((m) => m.status === 'expired');
  const pharmacy = pharmacyByPatient[patient.id] ?? '';

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Läkemedel' }]} />
          <h1 className="jtitle">Läkemedel</h1>
          <p className="jlead" style={{ maxWidth: 640 }}>
            Här ser du dina recept, kan begära förnyelse och välja vilket apotek du helst hämtar ut
            på. En begärd förnyelse skickas till din förskrivare och visas som väntande tills den
            är godkänd.
          </p>

          <div className="grid grid--sidebar" style={{ alignItems: 'start' }}>
            <div>
              <h2>Aktuella recept</h2>
              {current.length === 0 && (
                <p className="spanel__note">Du har inga aktuella recept.</p>
              )}
              {current.map((m) => (
                <article className="hrow" key={m.id}>
                  <div className="hrow__main">
                    <h3>
                      {m.name} {m.strength}
                    </h3>
                    <p className="hrow__dose">
                      {m.form} – {m.dosage}
                    </p>
                    <p className="hrow__meta">
                      Förskrivet av {m.prescriber} · ATC {m.atc} · Giltigt till {fmtDate(m.expires)}
                    </p>
                  </div>
                  <div className="hrow__side">
                    {statusBadge(m)}
                    {m.status === 'active' && (
                      <button
                        className="btn btn--primary btn--sm"
                        type="button"
                        onClick={() => requestRenewal(m.id, patient.name)}
                      >
                        Förnya recept
                      </button>
                    )}
                    {m.status === 'renewal-requested' && (
                      <span className="hint">Skickad till {m.prescriber}</span>
                    )}
                  </div>
                </article>
              ))}

              {expired.length > 0 && (
                <>
                  <h2 style={{ marginTop: 24 }}>Utgångna recept</h2>
                  {expired.map((m) => (
                    <article className="hrow hrow--dim" key={m.id}>
                      <div className="hrow__main">
                        <h3>
                          {m.name} {m.strength}
                        </h3>
                        <p className="hrow__dose">
                          {m.form} – {m.dosage}
                        </p>
                        <p className="hrow__meta">Gick ut {fmtDate(m.expires)}. Kontakta din mottagning om du behöver ett nytt recept.</p>
                      </div>
                      <div className="hrow__side">{statusBadge(m)}</div>
                    </article>
                  ))}
                </>
              )}
            </div>

            <aside>
              <section className="card">
                <div className="card__kicker">Ditt apotek</div>
                <h3 style={{ marginTop: 4 }}>Välj apotek</h3>
                <p style={{ color: 'var(--c-ink-2)' }}>
                  Apoteket du väljer förbereder dina uttag så att de är klara att hämta.
                </p>
                <label className="field">
                  <span className="sr-only">Apotek</span>
                  <select value={pharmacy} onChange={(e) => setPharmacy(patient.id, e.target.value)}>
                    <option value="">Inget valt</option>
                    {pharmacies.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </label>
                {pharmacy && (
                  <p className="hint" style={{ marginTop: 8 }}>
                    Dina recept expedieras i första hand av {pharmacy}.
                  </p>
                )}
              </section>

              <section className="notice" style={{ marginTop: 14 }}>
                <strong>Frågor om dina läkemedel?</strong>
                <p style={{ margin: '6px 0 0' }}>
                  Skicka ett meddelande till din mottagning via Inkorgen, eller ring 1177 för
                  rådgivning dygnet runt.
                </p>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

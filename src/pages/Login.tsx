import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { caretakers, patients } from '../data/journal';
import { useAuth } from '../services/auth';
import { Crumbs } from '../components/Bits';

type Mode = 'patient' | 'staff';

export default function Login() {
  const { signIn, signInAsPatient } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('patient');
  const [staffId, setStaffId] = useState(caretakers[0].id);
  const [patientId, setPatientId] = useState(patients[0].id);
  const [pending, setPending] = useState(false);

  // Grouped so it is obvious which templates an account will unlock.
  const groups = useMemo(() => {
    const byProfession = new Map<string, typeof caretakers>();
    for (const c of caretakers) {
      byProfession.set(c.profession, [...(byProfession.get(c.profession) ?? []), c]);
    }
    return [...byProfession.entries()];
  }, []);

  function submit() {
    setPending(true);
    // Stands in for the BankID / SITHS round-trip.
    setTimeout(() => {
      if (mode === 'patient') {
        signInAsPatient(patientId);
        navigate('/e-tjanster');
      } else {
        signIn(staffId);
        navigate('/for-vardpersonal');
      }
    }, 700);
  }

  return (
    <>
      <Crumbs trail={[{ label: 'Start', to: '/' }, { label: 'Logga in' }]} />
      <div className="page">
        <div className="wrap" style={{ maxWidth: 560 }}>
          <h1>Logga in</h1>
          <p style={{ color: 'var(--c-ink-2)' }}>
            Välj hur du vill legitimera dig. I den här demon simuleras inloggningen.
          </p>

          <div className="row" style={{ marginBottom: 18 }}>
            <button
              type="button"
              className={`btn btn--sm ${mode === 'patient' ? 'btn--primary' : 'btn--quiet'}`}
              onClick={() => setMode('patient')}
            >
              Som privatperson
            </button>
            <button
              type="button"
              className={`btn btn--sm ${mode === 'staff' ? 'btn--primary' : 'btn--quiet'}`}
              onClick={() => setMode('staff')}
            >
              Som vårdpersonal
            </button>
          </div>

          <div className="card stack">
            {mode === 'patient' ? (
              <div className="field">
                <label htmlFor="login-patient">Välj konto</label>
                <select id="login-patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} – {p.personnummer}
                    </option>
                  ))}
                </select>
                <p className="hint">
                  Du kommer till e-tjänsterna och kan läsa din egen journal.
                </p>
              </div>
            ) : (
              <div className="field">
                <label htmlFor="login-user">Välj konto</label>
                <select id="login-user" value={staffId} onChange={(e) => setStaffId(e.target.value)}>
                  {groups.map(([profession, members]) => (
                    <optgroup key={profession} label={profession}>
                      {members.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} – {c.role}, {c.department}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
                <p className="hint">Kontona representerar läkare och omvårdnadspersonal med journalbehörighet.</p>
              </div>
            )}

            <button className="btn btn--primary" type="button" onClick={submit} disabled={pending}>
              {pending ? 'Legitimerar…' : 'Logga in med BankID'}
            </button>
            <button className="btn btn--quiet" type="button" onClick={submit} disabled={pending}>
              {mode === 'staff' ? 'Logga in med SITHS-kort' : 'Logga in med Freja eID+'}
            </button>
          </div>

          <div className="notice notice--warn" style={{ marginTop: 24 }}>
            <strong>Demo</strong>
            <p style={{ margin: '4px 0 0' }}>
              Ingen riktig legitimering sker och all patientdata är påhittad.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

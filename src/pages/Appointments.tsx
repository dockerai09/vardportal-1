import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';
import { facilities } from '../data/facilities';
import type { Appointment, AppointmentKind } from '../types';

/* Bokade tider, modelled on the NHS App's appointment management: upcoming
 * and past visits in one list, self-service booking against published slots,
 * and cancellation that keeps the row visible – the NHS keeps cancelled
 * slots on record because visible history measurably reduces no-shows. */

const KINDS: Array<{ id: AppointmentKind; label: string }> = [
  { id: 'besok', label: 'Mottagningsbesök' },
  { id: 'video', label: 'Videobesök' },
  { id: 'telefon', label: 'Telefontid' },
];

const kindLabel = (k: AppointmentKind) => KINDS.find((x) => x.id === k)?.label ?? k;

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

/** Published bookable slots: the next five weekdays, three times a day.
 *  Deterministic instead of random so the list is stable across renders. */
function upcomingSlots(): string[] {
  const out: string[] = [];
  const d = new Date();
  while (out.length < 15) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day === 0 || day === 6) continue;
    for (const [h, m] of [[8, 30], [11, 0], [14, 30]] as const) {
      const t = new Date(d);
      t.setHours(h, m, 0, 0);
      out.push(t.toISOString());
    }
  }
  return out;
}

function StatusBadge({ a }: { a: Appointment }) {
  if (a.status === 'cancelled') return <span className="badge badge--muted">Avbokad</span>;
  if (a.status === 'completed') return <span className="badge badge--muted">Genomförd</span>;
  return <span className="badge badge--good">Bokad</span>;
}

export default function Appointments() {
  const { patient, user } = useAuth();
  const { appointments, bookAppointment, cancelAppointment } = useHealth();

  const [facilityName, setFacilityName] = useState('');
  const [kind, setKind] = useState<AppointmentKind>('besok');
  const [reason, setReason] = useState('');
  const [slot, setSlot] = useState('');
  const [confirmation, setConfirmation] = useState<Appointment | null>(null);

  const slots = useMemo(() => upcomingSlots(), []);
  const bookable = facilities.filter((f) => f.eServices && f.type !== 'Hemtjänst');

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = appointments
    .filter((a) => a.patientId === patient.id)
    .sort((a, b) => a.start.localeCompare(b.start));
  const upcoming = mine.filter((a) => a.status === 'booked' && a.start >= new Date().toISOString());
  const history = mine
    .filter((a) => a.status !== 'booked' || a.start < new Date().toISOString())
    .reverse();

  const canBook = facilityName && reason.trim() && slot;

  const submit = () => {
    if (!canBook) return;
    const appt = bookAppointment({ patientId: patient.id, facilityName, reason: reason.trim(), start: slot, kind });
    setConfirmation(appt);
    setReason('');
    setSlot('');
  };

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Bokade tider' }]} />
          <h1 className="jtitle">Bokade tider</h1>

          <div className="grid grid--sidebar" style={{ alignItems: 'start' }}>
            <div>
              <h2>Kommande</h2>
              {upcoming.length === 0 && <p className="spanel__note">Du har inga kommande bokade tider.</p>}
              {upcoming.map((a) => (
                <article className="hrow" key={a.id}>
                  <div className="hrow__main">
                    <h3>{a.reason}</h3>
                    <p className="hrow__dose">
                      {fmtWhen(a.start)} · {kindLabel(a.kind)} · {a.durationMin} min
                    </p>
                    <p className="hrow__meta">
                      {a.facilityName} · {a.caregiver}
                    </p>
                  </div>
                  <div className="hrow__side">
                    <StatusBadge a={a} />
                    <button className="btn btn--ghost btn--sm" type="button" onClick={() => cancelAppointment(a.id)}>
                      Avboka
                    </button>
                  </div>
                </article>
              ))}

              {history.length > 0 && (
                <>
                  <h2 style={{ marginTop: 24 }}>Tidigare och avbokade</h2>
                  {history.map((a) => (
                    <article className="hrow hrow--dim" key={a.id}>
                      <div className="hrow__main">
                        <h3>{a.reason}</h3>
                        <p className="hrow__dose">
                          {fmtWhen(a.start)} · {kindLabel(a.kind)}
                        </p>
                        <p className="hrow__meta">{a.facilityName}</p>
                      </div>
                      <div className="hrow__side">
                        <StatusBadge a={a} />
                      </div>
                    </article>
                  ))}
                </>
              )}
            </div>

            <aside>
              <section className="card">
                <div className="card__kicker">Boka ny tid</div>
                {confirmation && (
                  <div className="notice" style={{ margin: '10px 0' }}>
                    <strong>Tiden är bokad</strong>
                    <p style={{ margin: '6px 0 0' }}>
                      {confirmation.reason}, {fmtWhen(confirmation.start)} hos {confirmation.facilityName}.
                    </p>
                  </div>
                )}
                <label className="field">
                  Mottagning
                  <select value={facilityName} onChange={(e) => setFacilityName(e.target.value)}>
                    <option value="">Välj mottagning</option>
                    {bookable.map((f) => (
                      <option key={f.id} value={f.name}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Typ av besök
                  <select value={kind} onChange={(e) => setKind(e.target.value as AppointmentKind)}>
                    {KINDS.map((k) => (
                      <option key={k.id} value={k.id}>
                        {k.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  Vad gäller besöket?
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="T.ex. ont i halsen sedan en vecka"
                  />
                </label>
                <label className="field">
                  Ledig tid
                  <select value={slot} onChange={(e) => setSlot(e.target.value)}>
                    <option value="">Välj tid</option>
                    {slots.map((s) => (
                      <option key={s} value={s}>
                        {fmtWhen(s)}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="btn btn--primary btn--sm" type="button" disabled={!canBook} onClick={submit}>
                  Boka tiden
                </button>
              </section>

              <section className="notice notice--warn" style={{ marginTop: 14 }}>
                <strong>Kan du inte komma?</strong>
                <p style={{ margin: '6px 0 0' }}>
                  Avboka senast 24 timmar innan, annars kan en avgift tas ut. Tiden går då till
                  någon annan som väntar.
                </p>
              </section>
            </aside>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

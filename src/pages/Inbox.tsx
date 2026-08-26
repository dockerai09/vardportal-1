import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';

/* Inkorg – secure messaging with the mottagning, the pattern sundhed.dk and
 * US patient portals (MyChart) ship: threaded conversations tied to a unit,
 * unread state, and free-text questions instead of phone queues. */

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const UNITS = [
  'Södermalms vårdcentral',
  'Capio Vårdcentral Kungsholmen',
  'Norra Stockholms psykiatri',
  '1177 Sjukvårdsrådgivningen',
];

export default function Inbox() {
  const { patient, user } = useAuth();
  const { threads, sendMessage, startThread, markThreadRead } = useHealth();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [composing, setComposing] = useState(false);
  const [subject, setSubject] = useState('');
  const [unit, setUnit] = useState(UNITS[0]);
  const [body, setBody] = useState('');

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = threads.filter((t) => t.patientId === patient.id);
  const selected = mine.find((t) => t.id === selectedId) ?? null;

  const open = (id: string) => {
    setSelectedId(id);
    setComposing(false);
    setReply('');
    markThreadRead(id);
  };

  const send = () => {
    if (!selected || !reply.trim()) return;
    sendMessage(selected.id, patient.name, reply.trim());
    setReply('');
  };

  const create = () => {
    if (!subject.trim() || !body.trim()) return;
    const t = startThread(patient.id, patient.name, unit, subject.trim(), body.trim());
    setSubject('');
    setBody('');
    setComposing(false);
    setSelectedId(t.id);
  };

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Inkorg' }]} />
          <div className="row" style={{ alignItems: 'baseline' }}>
            <h1 className="jtitle">Inkorg</h1>
            <span className="spacer" />
            <button
              className="btn btn--primary btn--sm"
              type="button"
              onClick={() => {
                setComposing(true);
                setSelectedId(null);
              }}
            >
              Nytt meddelande
            </button>
          </div>

          <div className="inbox" style={{ marginTop: 14 }}>
            <div className="inbox__list">
              {mine.length === 0 && <p className="spanel__note">Du har inga meddelanden.</p>}
              {mine.map((t) => {
                const last = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={t.id}
                    type="button"
                    className={`threadbtn${t.id === selectedId ? ' is-active' : ''}${t.readByPatient ? '' : ' is-unread'}`}
                    onClick={() => open(t.id)}
                  >
                    <span className="threadbtn__subject">
                      {!t.readByPatient && <span className="threadbtn__dot" aria-label="Oläst" />}
                      {t.subject}
                    </span>
                    <span className="threadbtn__meta">
                      {t.unit} · {fmtWhen(last.at)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div>
              {composing ? (
                <section className="card" style={{ maxWidth: 560 }}>
                  <div className="card__kicker">Nytt meddelande</div>
                  <label className="field">
                    Till
                    <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                      {UNITS.map((u) => (
                        <option key={u} value={u}>
                          {u}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Ämne
                    <input value={subject} onChange={(e) => setSubject(e.target.value)} />
                  </label>
                  <label className="field">
                    Meddelande
                    <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} />
                  </label>
                  <div className="row">
                    <button
                      className="btn btn--primary btn--sm"
                      type="button"
                      disabled={!subject.trim() || !body.trim()}
                      onClick={create}
                    >
                      Skicka
                    </button>
                    <button className="btn btn--quiet btn--sm" type="button" onClick={() => setComposing(false)}>
                      Avbryt
                    </button>
                  </div>
                  <p className="hint" style={{ marginTop: 10 }}>
                    Mottagningen svarar normalt inom två arbetsdagar. Vid akuta besvär, ring 1177
                    eller 112.
                  </p>
                </section>
              ) : selected ? (
                <section>
                  <h2 style={{ marginTop: 0 }}>{selected.subject}</h2>
                  <p className="hrow__meta" style={{ marginTop: -6 }}>
                    Konversation med {selected.unit}
                  </p>
                  {selected.messages.map((m) => (
                    <div key={m.id} className={`msg msg--${m.from === 'patient' ? 'patient' : 'care'}`}>
                      <p className="msg__meta">
                        {m.author} · {fmtWhen(m.at)}
                      </p>
                      <p>{m.text}</p>
                    </div>
                  ))}
                  <label className="field" style={{ maxWidth: '46em', marginTop: 14 }}>
                    Svara
                    <textarea rows={3} value={reply} onChange={(e) => setReply(e.target.value)} />
                  </label>
                  <button className="btn btn--primary btn--sm" type="button" disabled={!reply.trim()} onClick={send}>
                    Skicka svar
                  </button>
                </section>
              ) : (
                <p className="spanel__note">Välj en konversation i listan, eller skriv ett nytt meddelande.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

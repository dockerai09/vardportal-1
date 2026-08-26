import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { patients } from '../../data/journal';
import { defaultTemplateFor, templateById, templatesFor } from '../../data/templates';
import { canSign, guessSpeaker, structureConversation, transcriptToSource } from '../../services/journalEngine';
import { useAuth } from '../../services/auth';
import { useNotes } from '../../services/noteStore';
import { useHealth } from '../../services/healthStore';
import { adviseConversation } from './assistant';
import { Crumbs } from '../../components/Bits';
import {
  CodePanel,
  PatientPanel,
  SectionEditor,
  SpeakerToggle,
  Steps,
  TemplatePicker,
  Transcript,
  WarningList,
} from './parts';
import { useDictation } from './useDictation';
import type { SpeakerMode } from './parts';
import type { Speaker, TemplateId, Utterance } from '../../types';

/* Samtalsläge – the note is written while the conversation happens.
 *
 * Every finalised utterance is stamped with the speaker the clinician has
 * selected and re-run through the engine, so the draft on the right fills in
 * as they talk instead of being written up afterwards. */

const RESTRUCTURE_MS = 350;

/* A consultation runs for many minutes and a reload would otherwise lose all
 * of it, so the session is mirrored to storage as it goes and offered back. */
const SESSION_KEY = 'vardportal.session.v1';

interface SavedSession {
  caretakerId: string;
  patientId: string;
  templateId: TemplateId;
  utterances: Utterance[];
  startedAt: number;
  savedAt: number;
}

function loadSession(caretakerId: string): SavedSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (parsed.caretakerId !== caretakerId || !parsed.utterances?.length) return null;
    return parsed;
  } catch {
    return null;
  }
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch { /* ignore */ }
}

function elapsed(from: number, to: number) {
  const s = Math.max(0, Math.round((to - from) / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export default function LiveEncounter() {
  const { user } = useAuth();
  const { createNote, notes } = useNotes();
  const { labPanels, medications } = useHealth();
  const navigate = useNavigate();

  const available = useMemo(() => (user ? templatesFor(user.profession) : []), [user]);
  const [templateId, setTemplateId] = useState<TemplateId>(() =>
    user ? defaultTemplateFor(user) : 'omvardnad',
  );
  // A patient belongs to a ward, which staff carry as either unit or
  // department depending on where they work — match on both.
  const mine = useMemo(() => {
    if (!user) return patients;
    const here = (p: (typeof patients)[number]) => p.unit === user.unit || p.unit === user.department;
    return [...patients].sort((a, b) => Number(here(b)) - Number(here(a)));
  }, [user]);
  const [patientId, setPatientId] = useState(() => mine[0].id);

  const [utterances, setUtterances] = useState<Utterance[]>([]);
  const [speaker, setSpeaker] = useState<SpeakerMode>('auto');
  /** Utterance ids whose speaker was inferred without much to go on. */
  const [unsure, setUnsure] = useState<string[]>([]);
  // Read once on mount: an interrupted conversation is offered back rather
  // than silently dropped.
  const [restored, setRestored] = useState<SavedSession | null>(() =>
    user ? loadSession(user.id) : null,
  );
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [typed, setTyped] = useState('');

  // The speaker button changes often; the recogniser callback must see the
  // current value without being torn down and restarted.
  const speakerRef = useRef(speaker);
  useEffect(() => {
    speakerRef.current = speaker;
  }, [speaker]);

  const addUtterance = useCallback((text: string, mode: SpeakerMode) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    // In auto mode the sentence itself decides; a pinned mode always wins.
    const guess = mode === 'auto' ? guessSpeaker(trimmed) : { speaker: mode, confident: true };
    const id = `u-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setUtterances((prev) => [
      ...prev,
      { id, at: new Date().toISOString(), speaker: guess.speaker, text: trimmed, final: true },
    ]);
    if (!guess.confident) setUnsure((prev) => [...prev, id]);
  }, []);

  const { supported, listening, interim, error, start, stop } = useDictation(
    (text) => addUtterance(text, speakerRef.current),
    { autoRestart: true },
  );

  useEffect(() => {
    if (!listening) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [listening]);

  useEffect(() => {
    if (!user || utterances.length === 0) return;
    try {
      const session: SavedSession = {
        caretakerId: user.id,
        patientId,
        templateId,
        utterances,
        startedAt: startedAt ?? Date.now(),
        savedAt: Date.now(),
      };
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch { /* quota or private mode — the session stays in memory */ }
  }, [user, utterances, patientId, templateId, startedAt]);

  /* The draft is recomputed on a short delay so a burst of utterances costs
   * one pass, and the note visibly fills in while the conversation runs. */
  const [draft, setDraft] = useState(() => structureConversation([], templateId));
  useEffect(() => {
    const t = setTimeout(() => setDraft(structureConversation(utterances, templateId)), RESTRUCTURE_MS);
    return () => clearTimeout(t);
  }, [utterances, templateId]);

  /* The expert support reads the same conversation against the rest of the
   * journal — alerts, prescriptions, previous notes, lab values — and keys off
   * the debounced draft so it updates in the same beat as the note. */
  const insights = useMemo(() => {
    const p = patients.find((x) => x.id === patientId);
    if (!p) return [];
    return adviseConversation({
      patient: p,
      utterances,
      draftSections: draft.sections,
      draftCodes: draft.codes,
      previousNotes: notes,
      medications,
      labPanels,
    });
  }, [patientId, utterances, draft, notes, medications, labPanels]);

  if (!user) return <Navigate to="/logga-in" replace />;

  const template = templateById(templateId);
  const patient = patients.find((p) => p.id === patientId)!;
  const source = transcriptToSource(utterances);
  const filled = draft.sections.filter((s) =>
    [s.text, ...(s.subsections ?? []).map((x) => x.text)].join('').trim(),
  ).length;

  function beginSession() {
    if (startedAt === null) setStartedAt(Date.now());
    start();
  }

  function reassign(id: string, next: Speaker) {
    setUtterances((prev) => prev.map((u) => (u.id === id ? { ...u, speaker: next } : u)));
    // Correcting it by hand settles the question.
    setUnsure((prev) => prev.filter((x) => x !== id));
  }

  function resume(session: SavedSession) {
    setPatientId(session.patientId);
    setTemplateId(session.templateId);
    setUtterances(session.utterances);
    setStartedAt(session.startedAt);
    setRestored(null);
  }

  function discard() {
    clearSession();
    setRestored(null);
  }

  function remove(id: string) {
    setUtterances((prev) => prev.filter((u) => u.id !== id));
  }

  function finish(sign: boolean) {
    stop();
    clearSession();
    const note = createNote({
      patientId,
      caretakerId: user!.id,
      templateId,
      source,
      sections: draft.sections,
      codes: draft.codes,
      utterances,
    });
    navigate(`/for-vardpersonal/anteckning/${note.id}${sign ? '?signera=1' : ''}`);
  }

  const signable = canSign(draft.sections, source, templateId);
  const locked = utterances.length > 0 || listening;

  return (
    <>
      <Crumbs
        trail={[
          { label: 'Start', to: '/' },
          { label: 'För vårdpersonal', to: '/for-vardpersonal' },
          { label: 'Samtal' },
        ]}
      />
      <div className="page">
        <div className="wrap">
          <div className="section__head">
            <div>
              <h1 style={{ marginBottom: 4 }}>Samtalsläge</h1>
              <p className="hint" style={{ margin: 0 }}>
                Anteckningen skrivs medan du talar med patienten. {user.name} · {user.role} · {user.department}
              </p>
            </div>
          </div>

          <Steps current={listening || utterances.length ? 1 : 1} mode="conversation" />

          <div className="row" style={{ gap: 20, alignItems: 'flex-end', marginBottom: 18 }}>
            <div className="field" style={{ maxWidth: 380, marginBottom: 0 }}>
              <label htmlFor="patient">Person</label>
              <select
                id="patient"
                value={patientId}
                onChange={(e) => setPatientId(e.target.value)}
                disabled={locked}
              >
                {mine.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} – {p.unit}
                  </option>
                ))}
              </select>
            </div>
            <TemplatePicker
              templates={available}
              value={templateId}
              onChange={(id) => setTemplateId(id as TemplateId)}
            />
          </div>
          {locked && (
            <p className="hint" style={{ marginTop: -8 }}>
              Person och mall är låsta så länge samtalet pågår.
            </p>
          )}

          {restored && (
            <div className="notice" style={{ marginBottom: 16 }}>
              <strong>Du har ett avbrutet samtal</strong>
              <p style={{ margin: '4px 0 10px' }}>
                {restored.utterances.length} repliker sparade{' '}
                {new Date(restored.savedAt).toLocaleString('sv-SE', { dateStyle: 'short', timeStyle: 'short' })}.
                Inget går förlorat om webbläsaren stängs mitt i ett samtal.
              </p>
              <div className="row">
                <button className="btn btn--primary btn--sm" type="button" onClick={() => resume(restored)}>
                  Återuppta samtalet
                </button>
                <button className="btn btn--quiet btn--sm" type="button" onClick={discard}>
                  Förkasta
                </button>
              </div>
            </div>
          )}

          <div className={`recorder ${listening ? 'is-live' : ''}`}>
            <button
              type="button"
              className={`mic mic--lg ${listening ? 'is-live' : ''}`}
              onClick={listening ? stop : beginSession}
              disabled={!supported && !listening}
            >
              <span className="mic__dot" aria-hidden="true" />
              {listening ? 'Pausa inspelning' : utterances.length ? 'Återuppta samtal' : 'Starta samtal'}
            </button>

            <div className="recorder__meta">
              <span className="recorder__timer">{startedAt ? elapsed(startedAt, now) : '00:00'}</span>
              <span className="hint" style={{ margin: 0 }}>
                {utterances.length} repliker · {filled} av {template.sokord.length} sökord ifyllda
                {unsure.length > 0 && ` · ${unsure.length} att kontrollera`}
              </span>
            </div>

            <span className="spacer" />

            <div>
              <p className="hint" style={{ margin: '0 0 6px' }}>
                {speaker === 'auto' ? 'Talare känns igen automatiskt' : 'Talare låst till'}
              </p>
              <SpeakerToggle value={speaker} onChange={setSpeaker} />
            </div>
          </div>

          {!supported && (
            <div className="notice notice--warn" style={{ marginTop: 14 }}>
              <strong>Röstinspelning stöds inte i den här webbläsaren</strong>
              <p style={{ margin: '4px 0 0' }}>
                Skriv in replikerna nedan i stället – anteckningen struktureras på samma sätt.
              </p>
            </div>
          )}
          {error && (
            <div className="notice notice--warn" style={{ marginTop: 14 }}>
              <strong>{error}</strong>
            </div>
          )}

          <div className="jw" style={{ marginTop: 22 }}>
            <div>
              <div className="section__head">
                <h2 style={{ margin: 0 }}>Samtal</h2>
                <span className="hint" style={{ margin: 0 }}>
                  Klicka på talaren för att rätta vem som sa vad.
                </span>
              </div>

              <div className="card transcript-card">
                <Transcript
                  utterances={utterances}
                  interim={interim}
                  interimSpeaker={speaker === 'auto' ? 'other' : speaker}
                  onReassign={reassign}
                  onRemove={remove}
                  unsure={unsure}
                  follow
                />
              </div>

              <form
                className="row"
                style={{ marginTop: 12 }}
                onSubmit={(e) => {
                  e.preventDefault();
                  addUtterance(typed, speaker);
                  setTyped('');
                }}
              >
                <input
                  aria-label="Lägg till replik"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  placeholder={
                    speaker === 'auto'
                      ? 'Skriv en replik – talaren känns igen automatiskt…'
                      : `Skriv en replik som ${speaker === 'patient' ? 'patient' : speaker === 'clinician' ? 'vårdgivare' : 'annan'}…`
                  }
                  style={{ flex: '1 1 320px' }}
                />
                <button className="btn btn--quiet btn--sm" type="submit" disabled={!typed.trim()}>
                  Lägg till
                </button>
              </form>

              <div className="row" style={{ marginTop: 24 }}>
                <button
                  className="btn btn--primary"
                  type="button"
                  onClick={() => finish(false)}
                  disabled={utterances.length === 0}
                >
                  Avsluta och granska
                </button>
                <button
                  className="btn btn--ghost"
                  type="button"
                  onClick={() => finish(true)}
                  disabled={utterances.length === 0 || !signable}
                >
                  Avsluta och signera
                </button>
              </div>
              {utterances.length > 0 && !signable && (
                <p className="hint" style={{ marginTop: 8 }}>
                  Obligatoriska sökord saknas ännu – anteckningen kan sparas som utkast och kompletteras.
                </p>
              )}
            </div>

            <aside className="jw__aside">
              <div className="card">
                <div className="card__kicker">
                  Utkast växer fram {listening && <span className="livedot" aria-label="spelar in" />}
                </div>
                <p className="hint" style={{ marginTop: 0 }}>{template.title}</p>
                <SectionEditor sections={draft.sections} template={template} readOnly />
              </div>

              <div className="card">
                <div className="card__kicker">Expertstöd</div>
                {insights.length === 0 ? (
                  <p className="hint" style={{ margin: 0 }}>
                    Journalen läses medan ni samtalar – varningar, läkemedel, tidigare
                    anteckningar och provsvar dyker upp här när samtalet berör dem.
                  </p>
                ) : (
                  <ul className="assist">
                    {insights.map((i) => (
                      <li key={`${i.kind}-${i.title}`} className={`assist--${i.kind}`}>
                        <strong>{i.title}</strong>
                        <p>{i.detail}</p>
                        {i.source && <span className="assist__src">{i.source}</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <PatientPanel patient={patient} />

              <div className="card">
                <div className="card__kicker">Föreslagna koder</div>
                <CodePanel codes={draft.codes} readOnly />
              </div>

              <div className="card">
                <div className="card__kicker">Kvalitetsgranskning</div>
                <WarningList warnings={draft.warnings} />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

import { useMemo, useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { templateById } from '../../data/templates';
import { canSign, runQualityChecks, sectionsToText } from '../../services/journalEngine';
import { useAuth } from '../../services/auth';
import { caretakerById, patientById, useNotes } from '../../services/noteStore';
import { Crumbs, StatusBadge, formatDateTime } from '../../components/Bits';
import {
  AuditTrail,
  CodePanel,
  NotePreview,
  PatientPanel,
  SectionEditor,
  Steps,
  Transcript,
  WarningList,
} from './parts';

export default function NoteEditor() {
  const { id = '' } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const { notes, updateSections, updateCodes, setStatus } = useNotes();
  const [preview, setPreview] = useState(false);

  const note = notes.find((n) => n.id === id);

  const combined = useMemo(() => (note ? sectionsToText(note.sections) : ''), [note]);
  const warnings = useMemo(
    () => (note ? runQualityChecks(note.sections, combined, note.templateId) : []),
    [note, combined],
  );

  if (!user) return <Navigate to="/logga-in" replace />;

  if (!note) {
    return (
      <div className="page wrap">
        <h1>Anteckningen hittades inte</h1>
        <Link to="/for-vardpersonal">Tillbaka till översikten</Link>
      </div>
    );
  }

  const patient = patientById(note.patientId);
  const author = caretakerById(note.caretakerId);
  const template = templateById(note.templateId);
  const locked = note.status === 'signed';
  const signable = canSign(note.sections, combined, note.templateId);
  const step = note.status === 'signed' ? 3 : 2;
  const fromConversation = Boolean(note.utterances?.length);
  // Arriving from "avsluta och signera" – the click already happened upstream.
  const wantsSigning = params.get('signera') === '1' && !locked && signable;

  return (
    <>
      <Crumbs
        trail={[
          { label: 'Start', to: '/' },
          { label: 'För vårdpersonal', to: '/for-vardpersonal' },
          { label: patient?.name ?? 'Anteckning' },
        ]}
      />
      <div className="page">
        <div className="wrap">
          <div className="row" style={{ marginBottom: 6 }}>
            <h1 style={{ margin: 0 }}>{template.label}</h1>
            <StatusBadge status={note.status} />
            {fromConversation && <span className="badge badge--code">Från samtal</span>}
          </div>
          <p className="hint" style={{ marginTop: 0 }}>
            Skapad {formatDateTime(note.createdAt)} av {author?.name ?? 'okänd'} ({author?.role})
            {author?.department && ` · ${author.department}`}
            {note.signedAt && ` · Signerad ${formatDateTime(note.signedAt)}`}
          </p>

          <Steps current={step as 2 | 3} mode={fromConversation ? 'conversation' : 'dictation'} />

          {wantsSigning && (
            <div className="notice" style={{ marginBottom: 20 }}>
              <strong>Klar att signera</strong>
              <p style={{ margin: '4px 0 10px' }}>
                Samtalet är avslutat och alla obligatoriska sökord är ifyllda. Läs igenom och signera.
              </p>
              <button
                className="btn btn--primary btn--sm"
                type="button"
                onClick={() => setStatus(note.id, 'signed', user.name)}
              >
                Signera nu
              </button>
            </div>
          )}

          <div className="jw">
            <div>
              <div className="section__head">
                <h2 style={{ margin: 0 }}>{preview ? 'Förhandsgranskning' : 'Sökord'}</h2>
                <span className="spacer" />
                <button
                  type="button"
                  className="btn btn--quiet btn--sm"
                  onClick={() => setPreview((v) => !v)}
                >
                  {preview ? 'Redigera sökord' : 'Visa som i journalen'}
                </button>
              </div>
              {locked && !preview && <p className="hint" style={{ marginTop: 0 }}>Signerad anteckning kan inte ändras.</p>}

              {preview ? (
                <NotePreview note={note} template={template} author={author} />
              ) : (
                <SectionEditor
                  sections={note.sections}
                  template={template}
                  readOnly={locked}
                  onChange={(next) => updateSections(note.id, next)}
                />
              )}

              <div className="row" style={{ marginTop: 24 }}>
                {!locked && (
                  <>
                    <button
                      className="btn btn--primary"
                      type="button"
                      onClick={() => setStatus(note.id, 'signed', user.name)}
                      disabled={!signable}
                    >
                      Signera
                    </button>
                    {note.status === 'draft' && (
                      <button className="btn btn--ghost" type="button" onClick={() => setStatus(note.id, 'review', user.name)}>
                        Skicka för granskning
                      </button>
                    )}
                  </>
                )}
                {locked && (
                  <button className="btn btn--quiet" type="button" onClick={() => setStatus(note.id, 'draft', user.name)}>
                    Öppna för rättelse
                  </button>
                )}
                <Link className="btn btn--quiet" to="/for-vardpersonal">
                  Till översikten
                </Link>
              </div>
              {!locked && !signable && (
                <p className="hint" style={{ marginTop: 8 }}>Obligatoriska sökord saknas – anteckningen kan inte signeras.</p>
              )}

              <hr className="divider" />

              {fromConversation ? (
                <>
                  <h2>Inspelat samtal</h2>
                  <p className="hint" style={{ marginTop: 0 }}>
                    Underlaget som anteckningen byggdes av. Sparas med anteckningen och kan inte ändras i efterhand.
                  </p>
                  <div className="card transcript-card">
                    <Transcript utterances={note.utterances ?? []} />
                  </div>
                </>
              ) : (
                <>
                  <h2>Underlag</h2>
                  <div className="card" style={{ background: 'var(--c-bg-sunken)' }}>
                    <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>{note.source}</p>
                  </div>
                </>
              )}

              <hr className="divider" />

              <h2>Händelselogg</h2>
              <div className="card">
                <AuditTrail note={note} />
              </div>
            </div>

            <aside className="jw__aside">
              {patient && <PatientPanel patient={patient} />}

              <div className="card">
                <div className="card__kicker">Koder</div>
                <CodePanel codes={note.codes} readOnly={locked} onChange={(next) => updateCodes(note.id, next)} />
              </div>

              <div className="card">
                <div className="card__kicker">Kvalitetsgranskning</div>
                <WarningList warnings={warnings} />
              </div>
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { patients } from '../../data/journal';
import { defaultTemplateFor, templateById, templatesFor } from '../../data/templates';
import { canSign, sectionsToText, structureNote } from '../../services/journalEngine';
import { useAuth } from '../../services/auth';
import { useNotes } from '../../services/noteStore';
import { Crumbs } from '../../components/Bits';
import {
  CodePanel,
  DictationPanel,
  PatientPanel,
  SectionEditor,
  Steps,
  TemplatePicker,
  WarningList,
} from './parts';
import type { CodeSuggestion, JournalSection, TemplateId } from '../../types';

export default function NewNote() {
  const { user } = useAuth();
  const { createNote, setStatus } = useNotes();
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
  const [source, setSource] = useState('');
  const [structured, setStructured] = useState(false);
  const [sections, setSections] = useState<JournalSection[]>([]);
  const [codes, setCodes] = useState<CodeSuggestion[]>([]);

  const patient = patients.find((p) => p.id === patientId)!;
  const template = templateById(templateId);

  // Re-run the checks against whatever the caretaker has edited, not the draft.
  const edited = useMemo(() => sectionsToText(sections), [sections]);
  const warnings = useMemo(
    () => (structured ? structureNote(edited, templateId).warnings : []),
    [structured, edited, templateId],
  );
  const signable = structured && canSign(sections, edited, templateId);

  if (!user) return <Navigate to="/logga-in" replace />;

  function generate() {
    const result = structureNote(source, templateId);
    setSections(result.sections);
    setCodes(result.codes);
    setStructured(true);
  }

  function save(sign: boolean) {
    const note = createNote({ patientId, caretakerId: user!.id, templateId, source, sections, codes });
    if (sign) setStatus(note.id, 'signed', user!.name);
    navigate(`/for-vardpersonal/anteckning/${note.id}`);
  }

  return (
    <>
      <Crumbs
        trail={[
          { label: 'Start', to: '/' },
          { label: 'För vårdpersonal', to: '/for-vardpersonal' },
          { label: 'Ny anteckning' },
        ]}
      />
      <div className="page">
        <div className="wrap">
          <h1>Ny journalanteckning</h1>
          <Steps current={structured ? 2 : 1} />

          <div className="notice" style={{ marginBottom: 22 }}>
            <strong>Ska du träffa patienten nu?</strong>
            <p style={{ margin: '4px 0 10px' }}>
              I samtalsläget fylls anteckningen i medan ni pratar, i stället för att skrivas efteråt.
            </p>
            <Link className="btn btn--primary btn--sm" to="/for-vardpersonal/samtal">Starta samtal i stället</Link>
          </div>

          <div className="jw">
            <div>
              <div className="field" style={{ maxWidth: 460 }}>
                <label htmlFor="patient">Person</label>
                <select id="patient" value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  {mine.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} – {p.unit}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ marginBottom: 20 }}>
                <TemplatePicker
                  templates={available}
                  value={templateId}
                  onChange={(id) => {
                    setTemplateId(id as TemplateId);
                    setStructured(false);
                  }}
                />
              </div>

              <DictationPanel value={source} onChange={setSource} />

              <div className="row" style={{ marginTop: 18 }}>
                <button className="btn btn--primary" type="button" onClick={generate} disabled={!source.trim()}>
                  {structured ? 'Strukturera om' : 'Skapa strukturerat utkast'}
                </button>
                {structured && (
                  <button className="btn btn--quiet btn--sm" type="button" onClick={() => setStructured(false)}>
                    Dölj utkast
                  </button>
                )}
              </div>

              {structured && (
                <>
                  <hr className="divider" />
                  <div className="section__head">
                    <h2>Strukturerat utkast</h2>
                    <span className="hint">{template.title} · granska varje sökord innan du signerar.</span>
                  </div>
                  <SectionEditor sections={sections} template={template} onChange={setSections} />

                  <div className="row" style={{ marginTop: 24 }}>
                    <button className="btn btn--primary" type="button" onClick={() => save(true)} disabled={!signable}>
                      Signera och spara
                    </button>
                    <button className="btn btn--ghost" type="button" onClick={() => save(false)}>
                      Spara som utkast
                    </button>
                  </div>
                  {!signable && (
                    <p className="hint" style={{ marginTop: 8 }}>
                      Anteckningen kan inte signeras förrän obligatoriska sökord är ifyllda.
                    </p>
                  )}
                </>
              )}
            </div>

            <aside className="jw__aside">
              <PatientPanel patient={patient} />

              {structured && (
                <>
                  <div className="card">
                    <div className="card__kicker">Föreslagna koder</div>
                    <CodePanel codes={codes} onChange={setCodes} />
                    <p className="hint">Koder med låg träffsäkerhet är omarkerade och måste bekräftas manuellt.</p>
                  </div>

                  <div className="card">
                    <div className="card__kicker">Kvalitetsgranskning</div>
                    <WarningList warnings={warnings} />
                  </div>
                </>
              )}
            </aside>
          </div>
        </div>
      </div>
    </>
  );
}

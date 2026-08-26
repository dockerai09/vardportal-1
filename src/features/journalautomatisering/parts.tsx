import type {
  CodeSuggestion,
  Caretaker,
  JournalNote,
  JournalSection,
  NoteTemplate,
  Patient,
  Speaker,
  Utterance,
} from '../../types';
import { useEffect, useRef, useState } from 'react';
import type { QualityWarning } from '../../services/journalEngine';
import { Confidence, formatDateTime } from '../../components/Bits';
import { JournalBody } from '../../components/JournalBody';
import { phrasesFor } from '../../data/phrases';
import { groupedSokord } from '../../data/templates';
import type { TemplateId } from '../../types';
import { useDictation } from './useDictation';

const STEP_LABELS = {
  dictation: ['Diktera', 'Granska', 'Signera'],
  conversation: ['Samtal', 'Granska', 'Signera'],
} as const;

export function Steps({ current, mode = 'dictation' }: { current: 1 | 2 | 3; mode?: keyof typeof STEP_LABELS }) {
  return (
    <ol className="steps">
      {STEP_LABELS[mode].map((label, i) => {
        const n = i + 1;
        const cls = n < current ? 'is-done' : n === current ? 'is-current' : '';
        return (
          <li key={label} className={cls} aria-current={n === current ? 'step' : undefined}>
            <span aria-hidden="true">{n < current ? '✓' : n}</span> {label}
          </li>
        );
      })}
    </ol>
  );
}

/* ---------------------------------------------------------------- *
 *  Template selection
 * ---------------------------------------------------------------- */

export function TemplatePicker({
  templates,
  value,
  onChange,
}: {
  templates: NoteTemplate[];
  value: string;
  onChange: (id: string) => void;
}) {
  const active = templates.find((t) => t.id === value);
  return (
    <div className="field" style={{ maxWidth: 460 }}>
      <label htmlFor="template">Mall</label>
      <select id="template" value={value} onChange={(e) => onChange(e.target.value)}>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      {active && <p className="hint">{active.description}</p>}
    </div>
  );
}

/* ---------------------------------------------------------------- *
 *  Post-visit dictation (unchanged flow)
 * ---------------------------------------------------------------- */

export function DictationPanel({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  const { supported, listening, interim, error, start, stop } = useDictation((text) =>
    onChange(`${value} ${text}`.trim()),
  );

  return (
    <div className={`dictation ${listening ? 'is-live' : ''}`}>
      <div className="row">
        <button
          type="button"
          className={`mic ${listening ? 'is-live' : ''}`}
          onClick={listening ? stop : start}
          disabled={!supported}
        >
          <span className="mic__dot" aria-hidden="true" />
          {listening ? 'Stoppa diktering' : 'Diktera besöket'}
        </button>
        <span className="hint" style={{ margin: 0 }}>
          {supported
            ? 'Tala fritt om besöket – texten struktureras efter sökord.'
            : 'Diktering stöds inte i den här webbläsaren. Skriv texten nedan.'}
        </span>
      </div>

      {interim && <p className="interim">{interim}…</p>}
      {error && <p className="interim" style={{ color: 'var(--c-primary-dark)' }}>{error}</p>}

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="source">Underlag (fritext)</label>
        <textarea
          id="source"
          rows={8}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Exempel: Planerat morgonbesök. Britta uppgav att hon sovit bra men klagade på stelhet i höger höft. Mätte blodtryck 132/78 mmHg. Hjälpte till med dusch och påklädning. Gav läkemedel enligt dosett. Planerar uppföljning vid nästa besök."
        />
        <p className="hint">{value.trim() ? `${value.trim().split(/\s+/).length} ord` : 'Inget underlag ännu.'}</p>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- *
 *  Live conversation
 * ---------------------------------------------------------------- */

const SPEAKER_LABEL: Record<Speaker, string> = {
  patient: 'Patient',
  clinician: 'Vårdgivare',
  other: 'Annan',
};

/** 'auto' lets the sentence decide; the other positions pin it. */
export type SpeakerMode = Speaker | 'auto';

const MODE_LABEL: Record<SpeakerMode, string> = { ...SPEAKER_LABEL, auto: 'Automatiskt' };

export function SpeakerToggle({
  value,
  onChange,
  disabled = false,
}: {
  value: SpeakerMode;
  onChange: (next: SpeakerMode) => void;
  disabled?: boolean;
}) {
  return (
    <div className="speaker-toggle" role="group" aria-label="Vem talar">
      {(['auto', 'patient', 'clinician', 'other'] as SpeakerMode[]).map((s) => (
        <button
          key={s}
          type="button"
          className={`speaker-toggle__btn spk-${s} ${value === s ? 'is-on' : ''}`}
          onClick={() => onChange(s)}
          aria-pressed={value === s}
          disabled={disabled}
        >
          {MODE_LABEL[s]}
        </button>
      ))}
    </div>
  );
}

export function Transcript({
  utterances,
  interim,
  interimSpeaker,
  onReassign,
  onRemove,
  follow = false,
  unsure = [],
}: {
  utterances: Utterance[];
  interim?: string;
  interimSpeaker?: Speaker;
  onReassign?: (id: string, speaker: Speaker) => void;
  onRemove?: (id: string) => void;
  /** Keep the newest line in view while a conversation is being recorded. */
  follow?: boolean;
  /** Lines whose speaker was inferred from weak evidence — worth a glance. */
  unsure?: string[];
}) {
  const end = useRef<HTMLLIElement | null>(null);
  const count = utterances.length;

  useEffect(() => {
    if (follow) end.current?.scrollIntoView({ block: 'nearest' });
  }, [follow, count, interim]);

  if (utterances.length === 0 && !interim) {
    return (
      <p className="hint" style={{ margin: 0 }}>
        Inget inspelat ännu. Starta samtalet så fylls anteckningen i medan ni pratar.
      </p>
    );
  }

  // Cycling is faster than a menu when correcting attribution mid-conversation.
  const next: Record<Speaker, Speaker> = { patient: 'clinician', clinician: 'other', other: 'patient' };

  return (
    <ul className="transcript">
      {utterances.map((u) => (
        <li key={u.id} className={`spk-${u.speaker} ${unsure.includes(u.id) ? 'is-unsure' : ''}`}>
          <div className="transcript__meta">
            <button
              type="button"
              className="transcript__who"
              onClick={() => onReassign?.(u.id, next[u.speaker])}
              disabled={!onReassign}
              title={onReassign ? 'Byt talare' : undefined}
            >
              {SPEAKER_LABEL[u.speaker]}
            </button>
            {unsure.includes(u.id) && (
              <span className="transcript__unsure" title="Talaren gissades – kontrollera">
                kontrollera
              </span>
            )}
            <time dateTime={u.at}>{new Date(u.at).toLocaleTimeString('sv-SE', { hour: '2-digit', minute: '2-digit' })}</time>
            {onRemove && (
              <button type="button" className="transcript__del" onClick={() => onRemove(u.id)} aria-label="Ta bort replik">
                ×
              </button>
            )}
          </div>
          <p>{u.text}</p>
        </li>
      ))}
      {!interim && <li ref={end} aria-hidden="true" className="transcript__end" />}
      {interim && (
        <li className={`spk-${interimSpeaker ?? 'other'} is-interim`} ref={end}>
          <div className="transcript__meta">
            <span className="transcript__who">{SPEAKER_LABEL[interimSpeaker ?? 'other']}</span>
          </div>
          <p>{interim}…</p>
        </li>
      )}
    </ul>
  );
}

/* ---------------------------------------------------------------- *
 *  Structured draft
 * ---------------------------------------------------------------- */

function ConfidenceTag({ section }: { section: { text: string; confidence: number } }) {
  if (!section.text.trim()) return <span className="hint" style={{ margin: 0 }}>Tomt</span>;
  if (section.confidence >= 1) return <span className="badge badge--signed">Redigerad av personal</span>;
  return <Confidence value={section.confidence} />;
}

/** Snabbfraser for one field. Tapping appends, so a phrase can be combined
 *  with dictated text rather than replacing it. */
function Phrases({
  templateId,
  heading,
  onPick,
}: {
  templateId: TemplateId;
  heading: string;
  onPick: (text: string) => void;
}) {
  const list = phrasesFor(templateId, heading);
  if (list.length === 0) return null;
  return (
    <div className="phrases">
      {list.map((p) => (
        <button key={p.text} type="button" className="phrase" onClick={() => onPick(p.text)} title={p.text}>
          + {p.text}
        </button>
      ))}
    </div>
  );
}

/** Sentence-level triage. Moving a misfiled sentence is the correction staff
 *  make most, and doing it by hand means cutting from one box and pasting into
 *  another — this turns it into one choice. */
function MoveRows({
  text,
  targets,
  onMove,
}: {
  text: string;
  targets: string[];
  onMove: (sentence: string, target: string) => void;
}) {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+(?=[A-ZÅÄÖ])/)
    .map((x) => x.trim())
    .filter(Boolean);

  if (sentences.length === 0) return null;

  return (
    <ul className="moverows">
      {sentences.map((sentence, i) => (
        <li key={`${sentence}-${i}`}>
          <p>{sentence}</p>
          <label>
            <span className="sr-only">Flytta meningen till</span>
            <select
              value=""
              onChange={(e) => {
                if (e.target.value) onMove(sentence, e.target.value);
              }}
            >
              <option value="">Flytta till…</option>
              {targets.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </label>
        </li>
      ))}
    </ul>
  );
}

export function SectionEditor({
  sections,
  template,
  onChange,
  readOnly = false,
}: {
  sections: JournalSection[];
  template?: NoteTemplate;
  onChange?: (next: JournalSection[]) => void;
  readOnly?: boolean;
}) {
  const [organising, setOrganising] = useState(false);
  /** Phase groups the user has folded away to focus on the rest. */
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const helpFor = (name: string) => template?.sokord.find((s) => s.name === name)?.help;
  const requiredFor = (name: string) => template?.sokord.find((s) => s.name === name)?.required ?? false;

  /** Every heading text can be moved to, parents and children alike. */
  const targets = template
    ? template.sokord.flatMap((sp) => [sp.name, ...(sp.children ?? [])])
    : sections.map((x) => x.sokord);

  /** Append text to a heading, wherever in the tree it lives. */
  function appendTo(next: JournalSection[], heading: string, text: string): JournalSection[] {
    return next.map((sec) => {
      if (sec.sokord === heading) {
        return { ...sec, text: [sec.text.trim(), text].filter(Boolean).join(' '), confidence: 1 };
      }
      if (sec.subsections?.some((sub) => sub.name === heading)) {
        return {
          ...sec,
          confidence: 1,
          subsections: sec.subsections.map((sub) =>
            sub.name === heading
              ? { ...sub, text: [sub.text.trim(), text].filter(Boolean).join(' '), confidence: 1 }
              : sub,
          ),
        };
      }
      return sec;
    });
  }

  /** Remove one sentence from wherever it currently sits. */
  function removeFrom(next: JournalSection[], heading: string, sentence: string): JournalSection[] {
    const strip = (value: string) => value.replace(sentence, '').replace(/\s+/g, ' ').trim();
    return next.map((sec) => {
      if (sec.sokord === heading) return { ...sec, text: strip(sec.text) };
      if (sec.subsections?.some((sub) => sub.name === heading)) {
        return {
          ...sec,
          subsections: sec.subsections.map((sub) =>
            sub.name === heading ? { ...sub, text: strip(sub.text) } : sub,
          ),
        };
      }
      return sec;
    });
  }

  function move(from: string, sentence: string, to: string) {
    if (!onChange || from === to) return;
    onChange(appendTo(removeFrom(sections, from, sentence), to, sentence));
  }

  function addPhrase(heading: string, text: string) {
    if (!onChange) return;
    onChange(appendTo(sections, heading, text));
  }

  // A human edit means the machine's confidence no longer applies.
  function updateParent(index: number, text: string) {
    if (!onChange) return;
    onChange(
      sections.map((s, i) =>
        i === index ? { ...s, text, confidence: text === sections[i].text ? s.confidence : 1 } : s,
      ),
    );
  }

  function updateChild(index: number, childIndex: number, text: string) {
    if (!onChange) return;
    onChange(
      sections.map((s, i) => {
        if (i !== index || !s.subsections) return s;
        const subsections = s.subsections.map((sub, j) =>
          j === childIndex ? { ...sub, text, confidence: text === sub.text ? sub.confidence : 1 } : sub,
        );
        return { ...s, subsections, confidence: 1 };
      }),
    );
  }

  const rows = (text: string) => Math.max(2, Math.ceil(text.length / 90));

  /* ---- clinical phase groups: progress, jump nav and one-tap standard ---- */

  const fullOf = (s: JournalSection) =>
    [s.text, ...(s.subsections ?? []).map((x) => x.text)].join(' ').trim();
  const bySokord = new Map(sections.map((s, i) => [s.sokord, i] as const));

  const groups = template
    ? groupedSokord(template).map((g) => ({ name: g.name, names: g.sokord.map((s) => s.name) }))
    : [{ name: '', names: sections.map((s) => s.sokord) }];

  const slug = (text: string) => text.toLowerCase().replace(/[^a-zåäö0-9]+/gi, '-');
  const fieldId = (heading: string) => `sokord-falt-${slug(heading)}`;
  const groupId = (name: string) => `sokord-grupp-${slug(name)}`;

  function statsFor(names: string[]) {
    const list = names
      .map((n) => bySokord.get(n))
      .filter((i): i is number => i !== undefined)
      .map((i) => sections[i]);
    const filled = list.filter((s) => fullOf(s)).length;
    const missingRequired = list.some((s) => requiredFor(s.sokord) && !fullOf(s));
    return { filled, total: list.length, missingRequired };
  }

  /** Empty headings that have a snabbfras, so "fyll med standard" knows if it
   *  has anything to do. Children count individually. */
  function standardTargets(names: string[]): string[] {
    if (!template) return [];
    const out: string[] = [];
    for (const name of names) {
      const i = bySokord.get(name);
      if (i === undefined) continue;
      const s = sections[i];
      if (s.subsections) {
        for (const sub of s.subsections) {
          if (!sub.text.trim() && phrasesFor(template.id, sub.name).length > 0) out.push(sub.name);
        }
      } else if (!s.text.trim() && phrasesFor(template.id, name).length > 0) {
        out.push(name);
      }
    }
    return out;
  }

  /** One tap fills every empty field in the group with its first snabbfras —
   *  document the normal state at once, then edit only the deviations. */
  function fillStandard(names: string[]) {
    if (!onChange || !template) return;
    let next = sections;
    for (const heading of standardTargets(names)) {
      const phrase = phrasesFor(template.id, heading)[0];
      if (phrase) next = appendTo(next, heading, phrase.text);
    }
    if (next !== sections) onChange(next);
  }

  function firstEmptyHeading(): string | null {
    const candidates: Array<{ heading: string; required: boolean }> = [];
    for (const s of sections) {
      const required = requiredFor(s.sokord);
      if (s.subsections) {
        for (const sub of s.subsections) {
          if (!sub.text.trim()) candidates.push({ heading: sub.name, required });
        }
      } else if (!s.text.trim()) {
        candidates.push({ heading: s.sokord, required });
      }
    }
    return (candidates.find((c) => c.required) ?? candidates[0])?.heading ?? null;
  }

  function focusFirstEmpty() {
    const heading = firstEmptyHeading();
    if (!heading) return;
    setCollapsed([]);
    // The field may be inside a collapsed group; focus after it re-renders.
    setTimeout(() => {
      const el = document.getElementById(fieldId(heading));
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      (el as HTMLTextAreaElement | null)?.focus({ preventScroll: true });
    }, 0);
  }

  function renderSection(s: JournalSection, i: number) {
    const own = fullOf(s);
    const empty = !own;
    const low = !empty && s.confidence < 0.6;
    const help = helpFor(s.sokord);
    return (
      <div key={s.sokord} className={`sokord-card ${low ? 'is-low' : ''} ${empty ? 'is-empty' : ''}`}>
        <div className="sokord-card__head">
          <h3>
            {s.sokord}
            {requiredFor(s.sokord) && <span className="req" title="Obligatoriskt sökord"> *</span>}
          </h3>
          <span className="spacer" />
          <ConfidenceTag section={{ text: own, confidence: s.confidence }} />
        </div>
        <div className="sokord-card__body">
          {help && !readOnly && <p className="hint" style={{ marginTop: 0 }}>{help}</p>}

          {readOnly ? (
            s.text.trim() ? <p style={{ margin: 0 }}>{s.text}</p> : null
          ) : organising ? (
            <MoveRows
              text={s.text}
              targets={targets.filter((t) => t !== s.sokord)}
              onMove={(sentence, to) => move(s.sokord, sentence, to)}
            />
          ) : (
            <>
              <textarea
                id={fieldId(s.sokord)}
                aria-label={s.sokord}
                rows={rows(s.text)}
                value={s.text}
                onChange={(e) => updateParent(i, e.target.value)}
                placeholder={s.subsections ? `Allmänt under ${s.sokord}` : `Text under ${s.sokord}`}
              />
              {template && (
                <Phrases
                  templateId={template.id}
                  heading={s.sokord}
                  onPick={(text) => addPhrase(s.sokord, text)}
                />
              )}
            </>
          )}

          {readOnly && empty && <p style={{ margin: 0, color: 'var(--c-muted)' }}>Ingen text.</p>}

          {s.subsections?.map((sub, j) => {
            if (readOnly && !sub.text.trim()) return null;
            if (organising && !sub.text.trim()) return null;
            return (
              <div key={sub.name} className="subsokord">
                <div className="subsokord__head">
                  <h4>{sub.name}</h4>
                  <span className="spacer" />
                  <ConfidenceTag section={sub} />
                </div>
                {readOnly ? (
                  <p style={{ margin: 0 }}>{sub.text}</p>
                ) : organising ? (
                  <MoveRows
                    text={sub.text}
                    targets={targets.filter((t) => t !== sub.name)}
                    onMove={(sentence, to) => move(sub.name, sentence, to)}
                  />
                ) : (
                  <>
                    <textarea
                      id={fieldId(sub.name)}
                      aria-label={`${s.sokord} – ${sub.name}`}
                      rows={rows(sub.text)}
                      value={sub.text}
                      onChange={(e) => updateChild(i, j, e.target.value)}
                      placeholder={`Text under ${sub.name}`}
                    />
                    {template && (
                      <Phrases
                        templateId={template.id}
                        heading={sub.name}
                        onPick={(text) => addPhrase(sub.name, text)}
                      />
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const hasEmpty = firstEmptyHeading() !== null;

  return (
    <div>
      {!readOnly && onChange && (
        <div className="row" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`btn btn--sm ${organising ? 'btn--primary' : 'btn--quiet'}`}
            onClick={() => setOrganising((v) => !v)}
            aria-pressed={organising}
          >
            {organising ? 'Klar med omflyttning' : 'Flytta text mellan sökord'}
          </button>
          {hasEmpty && (
            <button type="button" className="btn btn--sm btn--quiet" onClick={focusFirstEmpty}>
              Hoppa till nästa tomma
            </button>
          )}
          <span className="hint" style={{ margin: 0 }}>
            {organising
              ? 'Välj ett nytt sökord för en mening som hamnat fel.'
              : 'Hamnade något under fel sökord?'}
          </span>
        </div>
      )}

      {groups.length > 1 && (
        <nav className="sgroup-nav" aria-label="Anteckningens delar">
          {groups.map((g) => {
            const { filled, total, missingRequired } = statsFor(g.names);
            return (
              <button
                key={g.name}
                type="button"
                className={`sgroup-nav__chip ${missingRequired ? 'is-warn' : filled === total ? 'is-done' : ''}`}
                onClick={() => {
                  setCollapsed((prev) => prev.filter((x) => x !== g.name));
                  document.getElementById(groupId(g.name))?.scrollIntoView({ block: 'start', behavior: 'smooth' });
                }}
              >
                {g.name} <span>{filled}/{total}</span>
              </button>
            );
          })}
        </nav>
      )}

      {groups.map((g) => {
        const idxs = g.names
          .map((n) => bySokord.get(n))
          .filter((i): i is number => i !== undefined);
        if (idxs.length === 0) return null;
        if (!g.name) return idxs.map((i) => renderSection(sections[i], i));

        const { filled, total, missingRequired } = statsFor(g.names);
        const isCollapsed = collapsed.includes(g.name) && !organising;
        const fillable = !readOnly && onChange && standardTargets(g.names).length > 0;
        return (
          <section key={g.name} id={groupId(g.name)} className="sgroup">
            <div className="sgroup__head">
              <button
                type="button"
                className="sgroup__toggle"
                onClick={() =>
                  setCollapsed((prev) =>
                    prev.includes(g.name) ? prev.filter((x) => x !== g.name) : [...prev, g.name],
                  )
                }
                aria-expanded={!isCollapsed}
              >
                <span aria-hidden="true">{isCollapsed ? '▸' : '▾'}</span> {g.name}
              </button>
              <span className={`sgroup__count ${missingRequired ? 'is-warn' : filled === total ? 'is-done' : ''}`}>
                {filled}/{total} ifyllda{missingRequired ? ' · obligatoriskt saknas' : ''}
              </span>
              <span className="spacer" />
              {fillable && !organising && (
                <button type="button" className="btn btn--quiet btn--sm" onClick={() => fillStandard(g.names)}>
                  Fyll tomma med standardfraser
                </button>
              )}
            </div>
            {!isCollapsed && idxs.map((i) => renderSection(sections[i], i))}
          </section>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- *
 *  Journal preview – the note as the journal system prints it
 * ---------------------------------------------------------------- */

export function NotePreview({
  note,
  template,
  author,
}: {
  note: JournalNote;
  template: NoteTemplate;
  author?: Caretaker;
}) {
  return (
    <article className="jprint">
      <header className="jprint__head">
        <div>
          <p className="jprint__kicker">Anteckning</p>
          <time dateTime={note.createdAt}>{formatDateTime(note.createdAt)}</time>
        </div>
        {note.status !== 'signed' && <span className="jprint__unsigned">Osignerad</span>}
      </header>

      <p className="jprint__by">
        <strong>Registrerad av</strong>
        <br />
        {author ? `${author.name} (${author.role})` : 'Okänd'}
        <br />
        {author?.department}
      </p>

      <h2 className="jprint__title">{template.title}</h2>

      <div className="jbody">
        <JournalBody sections={note.sections} />
      </div>
    </article>
  );
}

/* ---------------------------------------------------------------- *
 *  Codes, warnings, patient, audit
 * ---------------------------------------------------------------- */

export function CodePanel({
  codes,
  onChange,
  readOnly = false,
}: {
  codes: CodeSuggestion[];
  onChange?: (next: CodeSuggestion[]) => void;
  readOnly?: boolean;
}) {
  function toggle(index: number) {
    if (!onChange) return;
    onChange(codes.map((c, i) => (i === index ? { ...c, accepted: !c.accepted } : c)));
  }

  if (codes.length === 0) {
    return <p className="hint" style={{ margin: 0 }}>Inga koder föreslagna ännu.</p>;
  }

  return (
    <div>
      {codes.map((c, i) =>
        readOnly ? (
          <div key={`${c.system}${c.code}`} className={`codechip ${c.accepted ? 'is-on' : ''}`} style={{ cursor: 'default' }}>
            <span className="codechip__code">{c.code}</span>
            <span className="spacer">{c.label}</span>
            <span className="badge badge--code">{c.system}</span>
          </div>
        ) : (
          <button
            key={`${c.system}${c.code}`}
            type="button"
            className={`codechip ${c.accepted ? 'is-on' : ''}`}
            onClick={() => toggle(i)}
            aria-pressed={c.accepted}
          >
            <span aria-hidden="true">{c.accepted ? '☑' : '☐'}</span>
            <span className="codechip__code">{c.code}</span>
            <span className="spacer">{c.label}</span>
            <Confidence value={c.confidence} />
            <span className="badge badge--code">{c.system}</span>
          </button>
        ),
      )}
    </div>
  );
}

export function WarningList({ warnings }: { warnings: QualityWarning[] }) {
  if (warnings.length === 0) {
    return (
      <div className="notice" style={{ background: 'var(--c-ok-tint)', borderLeftColor: 'var(--c-ok)' }}>
        Inga kvalitetsbrister hittades.
      </div>
    );
  }
  return (
    <ul className="warnlist">
      {warnings.map((w) => (
        <li key={w.message} className={`lvl-${w.level}`}>
          <strong>{w.message}</strong>
          {w.hint && <p className="hint">{w.hint}</p>}
        </li>
      ))}
    </ul>
  );
}

export function PatientPanel({ patient }: { patient: Patient }) {
  return (
    <div className="card">
      <div className="card__kicker">Person</div>
      <h3 style={{ marginBottom: 2 }}>{patient.name}</h3>
      <p className="hint" style={{ marginTop: 0 }}>
        {patient.personnummer} · {patient.unit}
      </p>
      <div style={{ marginBottom: 10 }}>
        {patient.alerts.map((a) => (
          <span key={a} className="patient-alert">⚠ {a}</span>
        ))}
      </div>
      <div className="card__kicker" style={{ marginTop: 12 }}>Genomförandeplan</div>
      <p style={{ margin: 0, fontSize: '.92rem', color: 'var(--c-ink-2)' }}>{patient.carePlan}</p>
    </div>
  );
}

export function AuditTrail({ note }: { note: JournalNote }) {
  return (
    <ul className="audit">
      {note.audit.map((e, i) => (
        <li key={`${e.at}-${i}`}>
          <time dateTime={e.at}>{formatDateTime(e.at)}</time>
          <span>
            <strong>{e.actor}</strong> — {e.action}
          </span>
        </li>
      ))}
    </ul>
  );
}

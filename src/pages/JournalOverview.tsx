import { useMemo, useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { caretakerById, useNotes } from '../services/noteStore';
import { useHealth } from '../services/healthStore';
import { deriveRecords, type DerivedRecord } from '../services/journalViews';
import { templateById } from '../data/templates';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';
import { JournalBody, noteToText } from '../components/JournalBody';
import { JournalAside } from './Journalen';
import type { JournalNote } from '../types';

/* Journalöversikt – every record about this person, newest first, grouped by
 * year. Anteckningar expand into the note exactly as the journal prints it;
 * the other categories (diagnoser, läkemedel, provsvar, vaccinationer …) are
 * derived from the same content, so what the caretaker fills in during the
 * conversation is what shows up here. */

const PAGE = 20;

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAJ', 'JUN', 'JUL', 'AUG', 'SEP', 'OKT', 'NOV', 'DEC'];

type Filter = 'alla' | 'osignerade' | 'signerade';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'alla', label: 'Alla poster' },
  { value: 'osignerade', label: 'Endast osignerade' },
  { value: 'signerade', label: 'Endast signerade' },
];

function stamp(iso: string) {
  const d = new Date(iso);
  return { day: d.getDate(), month: MONTHS[d.getMonth()], year: d.getFullYear() };
}

function when(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function Record({ note }: { note: JournalNote }) {
  const [open, setOpen] = useState(false);
  const author = caretakerById(note.caretakerId);
  const template = templateById(note.templateId);
  const { day, month, year } = stamp(note.createdAt);
  const unsigned = note.status !== 'signed';

  function download() {
    const text = noteToText(note.sections, {
      title: template.title,
      at: when(note.createdAt),
      author: author ? `${author.name} (${author.role})` : 'Okänd',
      unit: author?.department ?? '',
    });
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `anteckning-${note.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <article className={`jrec ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="jrec__head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="jrec__date">
          <b>{day}</b>
          <span>{month}</span>
          <span>{year}</span>
        </span>
        <span className="jrec__id">
          <span className="jrec__kicker">Anteckningar</span>
          <span className="jrec__title">Anteckning</span>
          <span className="jrec__unit">{author?.department ?? '—'}</span>
          {unsigned && <span className="jrec__flag">Osignerad</span>}
        </span>
        <span className="jrec__chev" aria-hidden="true">{open ? '⌃' : '⌄'}</span>
      </button>

      {open && (
        <div className="jrec__body">
          {unsigned && (
            <div className="jrec__warn">
              <strong>
                <span className="jrec__warn-icon" aria-hidden="true">i</span> Osignerad anteckning
              </strong>
              <p>
                En anteckning som inte är signerad av hälso- och sjukvårdspersonal kan komma att
                ändras.
              </p>
            </div>
          )}

          <div className="jrec__meta">
            <h3>Anteckning</h3>
            <time dateTime={note.createdAt}>{when(note.createdAt)}</time>
            <span className="spacer" />
            <button type="button" className="jrec__dl" onClick={download}>
              <span aria-hidden="true">⤓</span> Ladda ner
            </button>
          </div>

          <p className="jrec__by">
            <strong>Registrerad av</strong>
            <br />
            {author ? `${author.name} (${author.role})` : 'Okänd'}
            <br />
            {author?.department}
          </p>

          <h4 className="jrec__type">{template.title}</h4>

          <div className="jbody">
            <JournalBody sections={note.sections} />
          </div>

          <div className="jrec__foot">
            <button type="button" onClick={() => setOpen(false)}>
              <span aria-hidden="true">⌃</span> Stäng
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

/** A derived category record — same row anatomy as a note, but the body is
 *  the label/value lines the category view carries. */
function DerivedRow({ record }: { record: DerivedRecord }) {
  const [open, setOpen] = useState(false);
  const { day, month, year } = stamp(record.at);

  return (
    <article className={`jrec ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="jrec__head"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span className="jrec__date">
          <b>{day}</b>
          <span>{month}</span>
          <span>{year}</span>
        </span>
        <span className="jrec__id">
          <span className="jrec__kicker">{record.category}</span>
          <span className="jrec__title">{record.title}</span>
          <span className="jrec__unit">{record.unit}</span>
          {record.unsigned && <span className="jrec__flag">Ur osignerad anteckning</span>}
        </span>
        <span className="jrec__chev" aria-hidden="true">{open ? '⌃' : '⌄'}</span>
      </button>

      {open && (
        <div className="jrec__body">
          <div className="jrec__meta">
            <h3>{record.title}</h3>
            <time dateTime={record.at}>{when(record.at)}</time>
          </div>
          <dl className="jrec__lines">
            {record.lines.map((l) => (
              <div key={l.label}>
                <dt>{l.label}</dt>
                <dd>{l.value}</dd>
              </div>
            ))}
          </dl>
          <div className="jrec__foot">
            <button type="button" onClick={() => setOpen(false)}>
              <span aria-hidden="true">⌃</span> Stäng
            </button>
          </div>
        </div>
      )}
    </article>
  );
}

type FeedItem =
  | { kind: 'note'; at: string; note: JournalNote }
  | { kind: 'derived'; at: string; record: DerivedRecord };

export default function JournalOverview() {
  const { patient, user } = useAuth();
  const { notes } = useNotes();
  const { labPanels, medications, vaccinations } = useHealth();
  const [params, setParams] = useSearchParams();
  const [filter, setFilter] = useState<Filter>('alla');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const category = params.get('kategori') ?? 'Alla kategorier';

  const mine = useMemo(
    () =>
      notes
        .filter((n) => n.patientId === patient?.id)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notes, patient],
  );

  const derived = useMemo(
    () =>
      patient
        ? deriveRecords({
            patient,
            notes: mine,
            medications: medications.filter((m) => m.patientId === patient.id),
            labPanels: labPanels.filter((p) => p.patientId === patient.id),
            vaccinations: vaccinations.filter((v) => v.patientId === patient.id),
          })
        : [],
    [patient, mine, medications, labPanels, vaccinations],
  );

  const categories = useMemo(
    () => ['Alla kategorier', 'Anteckningar', ...new Set(derived.map((r) => r.category))],
    [derived],
  );

  const matching = useMemo(() => {
    const q = query.trim().toLowerCase();

    const noteItems = mine
      .filter((n) => {
        if (category !== 'Alla kategorier' && category !== 'Anteckningar') return false;
        if (filter === 'osignerade' && n.status === 'signed') return false;
        if (filter === 'signerade' && n.status !== 'signed') return false;
        if (!q) return true;
        const haystack = [
          n.source,
          ...n.sections.flatMap((s) => [s.sokord, s.text, ...(s.subsections ?? []).flatMap((x) => [x.name, x.text])]),
          caretakerById(n.caretakerId)?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .map<FeedItem>((n) => ({ kind: 'note', at: n.createdAt, note: n }));

    // The signed/unsigned filter is about notes; derived records only join
    // the feed when that filter is not narrowing.
    const derivedItems =
      filter === 'alla'
        ? derived
            .filter((r) => {
              if (category !== 'Alla kategorier' && category !== r.category) return false;
              if (!q) return true;
              const haystack = [r.category, r.title, r.unit, ...r.lines.flatMap((l) => [l.label, l.value])]
                .join(' ')
                .toLowerCase();
              return haystack.includes(q);
            })
            .map<FeedItem>((r) => ({ kind: 'derived', at: r.at, record: r }))
        : [];

    return [...noteItems, ...derivedItems].sort((a, b) => b.at.localeCompare(a.at));
  }, [mine, derived, filter, query, category]);

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const visible = matching.slice(0, shown);

  // Records are grouped under the year they were written, newest year first.
  const years: Array<[number, FeedItem[]]> = [];
  for (const item of visible) {
    const y = new Date(item.at).getFullYear();
    const last = years[years.length - 1];
    if (last && last[0] === y) last[1].push(item);
    else years.push([y, [item]]);
  }

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs
            trail={[
              { label: 'Start', to: '/e-tjanster' },
              { label: 'Journalen', to: '/e-tjanster/journalen' },
              { label: 'Journalöversikt' },
            ]}
          />

          <div className="jlayout">
            <div>
              <h1 className="jtitle">Journalöversikt</h1>
              <p className="jlead">
                Här hittar du alla tillgängliga uppgifter ur din journal, i kronologisk ordning med
                den senaste överst. Observera att inga bokade besökstider visas här. För besök och
                tider, se avsnittet Bokade tider.
              </p>

              <div className="jcount">
                <span>
                  {matching.length} {matching.length === 1 ? 'post hittad' : 'poster hittade'}
                </span>
                <label>
                  <span className="sr-only">Välj kategori</span>
                  <select
                    value={category}
                    onChange={(e) => {
                      const next = e.target.value;
                      setParams(next === 'Alla kategorier' ? {} : { kategori: next });
                      setShown(PAGE);
                    }}
                  >
                    {categories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className="sr-only">Filtrera journalöversikten</span>
                  <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)}>
                    {FILTERS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="jsearch">
                <label htmlFor="jq" className="sr-only">Sök i din journal</label>
                <input
                  id="jq"
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShown(PAGE);
                  }}
                  placeholder="Sök i din journal, t.ex. sömn eller permission"
                />
              </div>

              <div className="jmissing">
                <span className="jmissing__q" aria-hidden="true">?</span> Är det något som saknas?
              </div>

              <div className="jhint">
                <span>Klicka på en rad för att se mer</span>
                <span className="spacer" />
                <span>
                  Visar {visible.length} av {matching.length}
                </span>
              </div>

              {years.map(([year, list]) => (
                <section key={year} className="jyear">
                  <h2>{year}</h2>
                  <div className="jyear__line">
                    {list.map((item) =>
                      item.kind === 'note' ? (
                        <Record key={item.note.id} note={item.note} />
                      ) : (
                        <DerivedRow key={item.record.id} record={item.record} />
                      ),
                    )}
                  </div>
                </section>
              ))}

              {matching.length === 0 && (
                <p className="jempty">Inga poster matchar din sökning.</p>
              )}

              {shown < matching.length && (
                <button
                  type="button"
                  className="btn btn--journal"
                  onClick={() => setShown((n) => n + PAGE)}
                >
                  Visa fler poster
                </button>
              )}
            </div>

            <div>
              <JournalAside current={category === 'Alla kategorier' ? 'Journalöversikt' : category} />
            </div>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

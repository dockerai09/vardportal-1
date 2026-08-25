import { useMemo, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { caretakerById, useNotes } from '../services/noteStore';
import { templateById } from '../data/templates';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';
import { JournalBody, noteToText } from '../components/JournalBody';
import { JournalAside } from './Journalen';
import type { JournalNote } from '../types';

/* Journalöversikt – every record about this person, newest first, grouped by
 * year. A row expands into the note exactly as the journal prints it, which is
 * the same structure the caretaker filled in during the conversation. */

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

export default function JournalOverview() {
  const { patient, user } = useAuth();
  const { notes } = useNotes();
  const [filter, setFilter] = useState<Filter>('alla');
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  const mine = useMemo(
    () =>
      notes
        .filter((n) => n.patientId === patient?.id)
        .slice()
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [notes, patient],
  );

  const matching = useMemo(() => {
    const q = query.trim().toLowerCase();
    return mine.filter((n) => {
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
    });
  }, [mine, filter, query]);

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const visible = matching.slice(0, shown);

  // Records are grouped under the year they were written, newest year first.
  const years: Array<[number, JournalNote[]]> = [];
  for (const n of visible) {
    const y = new Date(n.createdAt).getFullYear();
    const last = years[years.length - 1];
    if (last && last[0] === y) last[1].push(n);
    else years.push([y, [n]]);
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
                    {list.map((n) => (
                      <Record key={n.id} note={n} />
                    ))}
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
              <JournalAside current="Journalöversikt" />
            </div>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

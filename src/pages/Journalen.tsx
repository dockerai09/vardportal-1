import { useMemo, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useNotes } from '../services/noteStore';
import { useHealth } from '../services/healthStore';
import { countByCategory, deriveRecords } from '../services/journalViews';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';

/* Journalen – the landing page inside e-tjänster. Anteckningar come from the
 * journalföring flow; the other categories are derived views over the same
 * journal content, so they carry live counts instead of being placeholders. */

const overview = (category?: string) =>
  category
    ? `/e-tjanster/journalen/oversikt?kategori=${encodeURIComponent(category)}`
    : '/e-tjanster/journalen/oversikt';

/** Categories with a derived view. The rest 1177 lists but this demo has no
 *  source for stay visible and unlinked, saying plainly why. */
const DERIVED = [
  'Diagnoser',
  'Läkemedel',
  'Provsvar',
  'Uppmärksamhetsinformation',
  'Vaccinationer',
  'Vårdplaner',
] as const;

const UNBUILT = ['Funktionsstatus och ADL', 'Remisser', 'Tillväxt', 'Loggar och spärrar'];

export function JournalAside({ current }: { current?: string }) {
  const NAV: Array<{ label: string; category?: string; linked: boolean }> = [
    { label: 'Journalöversikt', linked: true },
    { label: 'Anteckningar', category: 'Anteckningar', linked: true },
    ...DERIVED.map((c) => ({ label: c, category: c, linked: true })),
    ...UNBUILT.map((c) => ({ label: c, linked: false })),
  ];
  return (
    <aside className="jaside">
      <Link className="jaside__search" to={overview()}>
        <span aria-hidden="true">⌕</span> Sök i din journal
      </Link>

      <div className="jaside__block">
        <h2>
          Vad vill du läsa? <span className="spanel__info" aria-hidden="true">i</span>
        </h2>
        <p>Du har valt att visa alla uppgifter.</p>
        <p>
          Du kan ändra ditt val från{' '}
          <Link to="/e-tjanster/journalen">Journalens startsida.</Link>
        </p>
      </div>

      <div className="jaside__block">
        <h2>Journalinformation</h2>
        <ul className="jaside__nav">
          {NAV.map((n) => (
            <li key={n.label} className={n.label === current ? 'is-current' : ''}>
              {n.linked ? <Link to={overview(n.category)}>{n.label}</Link> : <span>{n.label}</span>}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export default function Journalen() {
  const { patient, user } = useAuth();
  const { notes } = useNotes();
  const { labPanels, medications, vaccinations } = useHealth();
  const [showAll, setShowAll] = useState(true);
  const [open, setOpen] = useState(false);

  const counts = useMemo(() => {
    if (!patient) return new Map<string, number>();
    const mine = notes
      .filter((n) => n.patientId === patient.id)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    const derived = deriveRecords({
      patient,
      notes: mine,
      medications: medications.filter((m) => m.patientId === patient.id),
      labPanels: labPanels.filter((p) => p.patientId === patient.id),
      vaccinations: vaccinations.filter((v) => v.patientId === patient.id),
    });
    const byCategory = new Map<string, number>(countByCategory(derived));
    byCategory.set('Anteckningar', mine.length);
    return byCategory;
  }, [patient, notes, medications, labPanels, vaccinations]);

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const linked: Array<{ label: string; category: string }> = [
    { label: 'Anteckningar', category: 'Anteckningar' },
    ...DERIVED.map((c) => ({ label: c, category: c })),
  ];

  return (
    <EServiceChrome>
      <div className="mvk__banner">
        <div className="wrap">
          <span className="mvk__banner-icon" aria-hidden="true">!</span>
          <strong>
            Driftinformation: Region Norrbotten, Västra Götalandsregionen, Region Örebro, Capio
            S:t Göran Stockholm
          </strong>
          <span className="spacer" />
          <button type="button" className="mvk__banner-toggle">Visa meddelande ⌄</button>
        </div>
      </div>

      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: 'Journalen' }]} />

          <div className="jlayout">
            <div>
              <h1 className="jtitle">Journalen</h1>
              <p className="jlead">
                Välkommen till Journalen. Här kan du läsa dina journaluppgifter från vården. Du kan
                välja att se alla uppgifter i journalöversikten eller en typ av uppgift i taget.
              </p>

              <Link className="btn btn--journal" to={overview()}>
                Visa journalöversikt
              </Link>

              <ul className="jcats">
                {linked.map((c) => {
                  const count = counts.get(c.category) ?? 0;
                  return (
                    <li key={c.label}>
                      <Link to={overview(c.category)}>
                        <span aria-hidden="true">›</span> {c.label}
                        {count > 0 && <span className="jcats__count"> ({count})</span>}
                      </Link>
                    </li>
                  );
                })}
                {UNBUILT.map((label) => (
                  <li key={label}>
                    <span className="jcats__soon" title="Ingår inte i den här demon">
                      <span aria-hidden="true">›</span> {label}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="jaccordion">
                <button type="button" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
                  Vad du kan se i journalen
                  <span aria-hidden="true">{open ? '⌃' : '⌄'}</span>
                </button>
                {open && (
                  <div className="jaccordion__body">
                    <p>
                      Du ser uppgifter som vårdpersonal har dokumenterat om dig. En anteckning kan
                      vara osignerad, vilket betyder att den ännu inte är godkänd av den som skrev
                      den och kan komma att ändras.
                    </p>
                    <p>
                      Anteckningar som skapats med journalautomatisering visar samma sökord som
                      vårdpersonalen fyllde i under besöket. Diagnoser, läkemedel och andra
                      kategorier byggs automatiskt av innehållet i dina anteckningar, recept och
                      provsvar.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="jaside">
                <Link className="jaside__search" to={overview()}>
                  <span aria-hidden="true">⌕</span> Sök i din journal
                </Link>

                <div className="jaside__block">
                  <h2>
                    Vad vill du läsa? <span className="spanel__info" aria-hidden="true">i</span>
                  </h2>
                  <label className="jradio">
                    <input
                      type="radio"
                      name="visning"
                      checked={showAll}
                      onChange={() => setShowAll(true)}
                    />
                    Visa allt
                  </label>
                  <label className="jradio">
                    <input
                      type="radio"
                      name="visning"
                      checked={!showAll}
                      onChange={() => setShowAll(false)}
                    />
                    Dölj nya uppgifter
                  </label>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

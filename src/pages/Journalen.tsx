import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';

/* Journalen – the landing page inside e-tjänster. Everything except
 * "Anteckningar" is a placeholder here; the note flow is the part this portal
 * actually implements end to end. */

const CATEGORIES: Array<{ label: string; to?: string }> = [
  { label: 'Anteckningar', to: '/e-tjanster/journalen/oversikt' },
  { label: 'Diagnoser' },
  { label: 'Funktionsstatus och ADL' },
  { label: 'Läkemedel' },
  { label: 'Provsvar' },
  { label: 'Remisser' },
  { label: 'Tillväxt' },
  { label: 'Uppmärksamhetsinformation' },
  { label: 'Vaccinationer' },
  { label: 'Vårdplaner' },
  { label: 'Loggar och spärrar' },
];

export function JournalAside({ current }: { current?: string }) {
  const NAV = [
    'Journalöversikt',
    'Anteckningar',
    'Diagnoser',
    'Funktionsstatus och ADL',
    'Läkemedel',
    'Provsvar',
    'Remisser',
    'Tillväxt',
    'Uppmärksamhetsinformation',
    'Vaccinationer',
    'Vårdplaner',
    'Loggar och spärrar',
  ];
  return (
    <aside className="jaside">
      <Link className="jaside__search" to="/e-tjanster/journalen/oversikt">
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
            <li key={n} className={n === current ? 'is-current' : ''}>
              {n === 'Journalöversikt' || n === 'Anteckningar' ? (
                <Link to="/e-tjanster/journalen/oversikt">{n}</Link>
              ) : (
                <span>{n}</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

export default function Journalen() {
  const { patient, user } = useAuth();
  const [showAll, setShowAll] = useState(true);
  const [open, setOpen] = useState(false);

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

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

              <Link className="btn btn--journal" to="/e-tjanster/journalen/oversikt">
                Visa journalöversikt
              </Link>

              <ul className="jcats">
                {CATEGORIES.map((c) => (
                  <li key={c.label}>
                    {c.to ? (
                      <Link to={c.to}>
                        <span aria-hidden="true">›</span> {c.label}
                      </Link>
                    ) : (
                      <span className="jcats__soon" title="Ingår inte i den här demon">
                        <span aria-hidden="true">›</span> {c.label}
                      </span>
                    )}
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
                      vårdpersonalen fyllde i under besöket.
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div>
              <div className="jaside">
                <Link className="jaside__search" to="/e-tjanster/journalen/oversikt">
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

import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useNotes } from '../services/noteStore';
import { useHealth } from '../services/healthStore';
import { EServiceChrome, ServiceLink, ServicePanel } from '../components/EServiceChrome';

const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString('sv-SE', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export default function EServices() {
  const { patient, user } = useAuth();
  const { notes } = useNotes();
  const { appointments, labPanels, medications, threads } = useHealth();

  // Staff have their own workspace; e-tjänster is the person's own record.
  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = notes.filter((n) => n.patientId === patient.id);
  const unsigned = mine.filter((n) => n.status !== 'signed').length;

  /* The start page surfaces counts and the next event the way the NHS App's
   * home screen does, so the tiles answer "is anything waiting for me?"
   * without a click. */
  const unread = threads.filter((t) => t.patientId === patient.id && !t.readByPatient).length;
  const nextAppt = appointments
    .filter((a) => a.patientId === patient.id && a.status === 'booked' && a.start >= new Date().toISOString())
    .sort((a, b) => a.start.localeCompare(b.start))[0];
  const renewable = medications.filter(
    (m) => m.patientId === patient.id && m.status === 'active' && m.refillsLeft === 0,
  ).length;
  const readyResults = labPanels.filter((p) => p.patientId === patient.id && p.status === 'ready').length;

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <div className="mvk__grid">
            <div>
              <ServicePanel title="Översikt" info={false}>
                <ServiceLink to="/e-tjanster/inkorg">
                  Inkorg{unread > 0 && ` (${unread} oläst${unread === 1 ? '' : 'a'})`}
                </ServiceLink>
                <ServiceLink to="/e-tjanster/journalen">Journalen</ServiceLink>
                <ServiceLink to="/e-tjanster/bokade-tider">
                  Bokade tider{nextAppt && ` – nästa ${fmtWhen(nextAppt.start)}`}
                </ServiceLink>
                <Link className="slink slink--add" to="/e-tjanster/bokade-tider">
                  <span aria-hidden="true">+</span> Boka ny tid
                </Link>
              </ServicePanel>

              <ServicePanel title="Läkemedelstjänster">
                <ServiceLink to="/e-tjanster/lakemedel">Se receptinformation</ServiceLink>
                <ServiceLink to="/e-tjanster/lakemedel">
                  Förnya recept{renewable > 0 && ` (${renewable} utan uttag kvar)`}
                </ServiceLink>
              </ServicePanel>

              <ServicePanel title="Symtomguiden">
                <p className="spanel__note">
                  Osäker på om du behöver söka vård? Svara på några frågor och få råd om rätt
                  vårdnivå.
                </p>
                <Link className="btn btn--ghost btn--sm" to="/symtomguide">
                  Starta symtomguiden
                </Link>
              </ServicePanel>
            </div>

            <div>
              <ServicePanel title="Vårdval">
                <Link className="spanel__lead" to="/hitta-vard">Välj eller byt vårdval</Link>
                <ServiceLink to="/hitta-vard">{patient.unit}</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Intyg och vaccinationer">
                <ServiceLink to="/e-tjanster/intyg">Se dina vaccinationer</ServiceLink>
                <ServiceLink to="/e-tjanster/intyg">Visa vaccinationsbevis</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Regionen rekommenderar">
                <ServiceLink to="/e-tjanster/inkorg">Fråga en sjuksköterska på 1177</ServiceLink>
                <ServiceLink to="/e-tjanster/inkorg">Fråga psykiatrin</ServiceLink>
                <ServiceLink to="/e-tjanster/inkorg">
                  Lämna synpunkter och klagomål till din vårdgivare
                </ServiceLink>
                <ServiceLink to="/e-tjanster/provhantering">Provtagning</ServiceLink>
              </ServicePanel>
            </div>

            <div>
              <ServicePanel title="Egen provhantering">
                <ServiceLink to="/e-tjanster/provhantering">
                  Se provsvar{readyResults > 0 && ` (${readyResults} klara)`}
                </ServiceLink>
                <ServiceLink to="/e-tjanster/provhantering">Beställ provtagning</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Övriga tjänster">
                <ServiceLink to="/e-tjanster/ovriga-tjanster">Alla övriga tjänster</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Din journal" info={false}>
                <p className="spanel__note">
                  {mine.length} {mine.length === 1 ? 'post' : 'poster'} i din journal
                  {unsigned > 0 && `, varav ${unsigned} osignerade`}.
                </p>
                <Link className="btn btn--primary btn--sm" to="/e-tjanster/journalen/oversikt">
                  Visa journalöversikt
                </Link>
              </ServicePanel>
            </div>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { useNotes } from '../services/noteStore';
import { EServiceChrome, ServiceLink, ServicePanel } from '../components/EServiceChrome';

export default function EServices() {
  const { patient, user } = useAuth();
  const { notes } = useNotes();

  // Staff have their own workspace; e-tjänster is the person's own record.
  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const mine = notes.filter((n) => n.patientId === patient.id);
  const unread = mine.filter((n) => n.status !== 'signed').length;

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <div className="mvk__grid">
            <div>
              <ServicePanel title="Översikt" info={false}>
                <ServiceLink to="/e-tjanster/inkorg">Inkorg</ServiceLink>
                <ServiceLink to="/e-tjanster/journalen">Journalen</ServiceLink>
                <ServiceLink to="/e-tjanster/bokade-tider">Bokade tider</ServiceLink>
                <Link className="slink slink--add" to="/e-tjanster/bokade-tider">
                  <span aria-hidden="true">+</span> Boka ny tid
                </Link>
              </ServicePanel>

              <ServicePanel title="Läkemedelstjänster">
                <ServiceLink to="/e-tjanster/lakemedel">Se receptinformation</ServiceLink>
                <ServiceLink to="/e-tjanster/lakemedel">Förnya recept</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Genvägar">
                <p className="spanel__note">
                  Du kan lägga till en genväg till en tjänst genom att söka upp tjänsten och klicka
                  på stjärnan bredvid tjänstens namn.
                </p>
              </ServicePanel>
            </div>

            <div>
              <ServicePanel title="Vårdval">
                <Link className="spanel__lead" to="/hitta-vard">Välj eller byt vårdval</Link>
                <ServiceLink to="/hitta-vard">{patient.unit}</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Receptioner">
                <Link className="spanel__lead" to="/hitta-vard">Sök mottagning</Link>
              </ServicePanel>

              <ServicePanel title="Regionen rekommenderar">
                <ServiceLink to="/e-tjanster/inkorg">Fråga en sjuksköterska på 1177</ServiceLink>
                <ServiceLink to="/e-tjanster/inkorg">Fråga psykiatrin</ServiceLink>
                <ServiceLink to="/e-tjanster/inkorg">
                  Lämna synpunkter och klagomål till din vårdgivare
                </ServiceLink>
                <ServiceLink to="/e-tjanster/inkorg">
                  Lämna synpunkter och klagomål till Patientnämnden
                </ServiceLink>
                <ServiceLink to="/e-tjanster/provhantering">Provtagning</ServiceLink>
              </ServicePanel>
            </div>

            <div>
              <ServicePanel title="Provhantering">
                <ServiceLink to="/e-tjanster/provhantering">Beställ provtagning och se svar</ServiceLink>
                <ServiceLink to="/e-tjanster/provhantering">Registrera provtagningskit</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Övriga tjänster">
                <ServiceLink to="/e-tjanster/ovriga-tjanster">Alla övriga tjänster</ServiceLink>
              </ServicePanel>

              <ServicePanel title="Din journal" info={false}>
                <p className="spanel__note">
                  {mine.length} {mine.length === 1 ? 'post' : 'poster'} i din journal
                  {unread > 0 && `, varav ${unread} osignerade`}.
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

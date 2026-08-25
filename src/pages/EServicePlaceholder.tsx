import { Navigate, useLocation } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { useAuth } from '../services/auth';
import { EServiceChrome, MvkCrumbs } from '../components/EServiceChrome';

/* The tabs 1177 carries that this portal does not implement. They are routed
 * rather than dead links so the navigation behaves, and they say plainly that
 * the journal is the part that is built. */

const TITLES: Record<string, string> = {
  '/e-tjanster/inkorg': 'Inkorg',
  '/e-tjanster/bokade-tider': 'Bokade tider',
  '/e-tjanster/provhantering': 'Egen provhantering',
  '/e-tjanster/stod-behandling': 'Stöd och behandling',
  '/e-tjanster/intyg': 'Intyg',
  '/e-tjanster/ovriga-tjanster': 'Övriga tjänster',
  '/e-tjanster/lakemedel': 'Läkemedelstjänster',
  '/e-tjanster/installningar': 'Inställningar',
};

export default function EServicePlaceholder() {
  const { patient, user } = useAuth();
  const { pathname } = useLocation();

  if (!patient) return <Navigate to={user ? '/for-vardpersonal' : '/logga-in'} replace />;

  const title = TITLES[pathname] ?? 'E-tjänster';

  return (
    <EServiceChrome>
      <div className="page">
        <div className="wrap">
          <MvkCrumbs trail={[{ label: 'Start', to: '/e-tjanster' }, { label: title }]} />
          <h1 className="jtitle">{title}</h1>
          <div className="notice notice--warn" style={{ maxWidth: 620 }}>
            <strong>Ingår inte i den här demon</strong>
            <p style={{ margin: '6px 0 12px' }}>
              Den här portalen implementerar journalflödet: en vårdgivare fångar samtalet med dig
              och anteckningen hamnar i Journalen.
            </p>
            <Link className="btn btn--primary btn--sm" to="/e-tjanster/journalen">
              Till Journalen
            </Link>
          </div>
        </div>
      </div>
    </EServiceChrome>
  );
}

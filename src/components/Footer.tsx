import { Link } from 'react-router-dom';

const cols = [
  { title: '1177 på flera språk', links: ['Other languages', 'Lättläst svenska', 'Teckenspråk'] },
  { title: 'Om 1177', links: ['Om tjänsten', 'E-tjänster', 'Aktuellt', 'Kontakt'] },
  { title: 'Kontakt', links: ['Press', 'Digital tillgänglighet', 'Synpunkter'] },
  { title: 'Regler', links: ['Behandling av personuppgifter', 'Hantering av kakor', 'Inställningar för kakor'] },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <h2>1177 – tryggt om din hälsa och vård</h2>
        <p>1177 ger dig råd när du vill må bättre.</p>

        <div className="footer__cols">
          {cols.map((col) => (
            <div key={col.title}>
              <h3>{col.title}</h3>
              <ul>
                {col.links.map((l) => (
                  <li key={l}>
                    <a href="#top">{l}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="footer__legal">
          <span>1177 – en demonstrationsportal. Innehållet är påhittat och ska inte användas som medicinsk rådgivning.</span>
          <span className="spacer" />
          <Link to="/for-vardpersonal">För vårdpersonal</Link>
        </div>
      </div>
    </footer>
  );
}

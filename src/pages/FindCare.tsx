import { useMemo, useState } from 'react';
import { careTypes, facilities, municipalities } from '../data/facilities';
import { Crumbs } from '../components/Bits';

export default function FindCare() {
  const [q, setQ] = useState('');
  const [type, setType] = useState('');
  const [municipality, setMunicipality] = useState('');
  const [openOnly, setOpenOnly] = useState(false);

  const results = useMemo(
    () =>
      facilities.filter((f) => {
        if (q && !`${f.name} ${f.address} ${f.municipality}`.toLowerCase().includes(q.toLowerCase())) return false;
        if (type && f.type !== type) return false;
        if (municipality && f.municipality !== municipality) return false;
        if (openOnly && !f.openNow) return false;
        return true;
      }),
    [q, type, municipality, openOnly],
  );

  return (
    <>
      <Crumbs trail={[{ label: 'Start', to: '/' }, { label: 'Hitta vård' }]} />
      <div className="page">
        <div className="wrap">
          <h1>Hitta vård</h1>
          <p style={{ maxWidth: '62ch', fontSize: '1.05rem', color: 'var(--c-ink-2)' }}>
            Sök bland mottagningar i Stockholms län. Vid livshotande tillstånd, ring alltid 112.
          </p>

          <div className="grid grid--sidebar" style={{ marginTop: 24 }}>
            <form className="card" onSubmit={(e) => e.preventDefault()}>
              <h2 style={{ fontSize: '1rem', marginBottom: 16 }}>Filtrera</h2>

              <div className="field">
                <label htmlFor="fc-q">Sök på namn eller adress</label>
                <input id="fc-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="t.ex. Södermalm" />
              </div>

              <div className="field">
                <label htmlFor="fc-type">Typ av mottagning</label>
                <select id="fc-type" value={type} onChange={(e) => setType(e.target.value)}>
                  <option value="">Alla</option>
                  {careTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div className="field">
                <label htmlFor="fc-mun">Kommun</label>
                <select id="fc-mun" value={municipality} onChange={(e) => setMunicipality(e.target.value)}>
                  <option value="">Alla</option>
                  {municipalities.map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </select>
              </div>

              <div className="field row" style={{ gap: 8 }}>
                <input
                  id="fc-open"
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                  style={{ width: 'auto' }}
                />
                <label htmlFor="fc-open" style={{ margin: 0 }}>Visa bara öppna nu</label>
              </div>
            </form>

            <div>
              <p className="hint" style={{ marginTop: 0 }}>{results.length} mottagningar</p>
              <div className="stack">
                {results.map((f) => (
                  <div key={f.id} className="card">
                    <div className="row">
                      <div className="card__kicker" style={{ margin: 0 }}>{f.type}</div>
                      <span className={`badge ${f.openNow ? 'badge--signed' : 'badge--draft'}`}>
                        {f.openNow ? 'Öppet nu' : 'Stängt'}
                      </span>
                      {f.eServices && <span className="badge badge--review">E-tjänster</span>}
                    </div>
                    <h3 style={{ margin: '10px 0 6px' }}>{f.name}</h3>
                    <p style={{ margin: 0, color: 'var(--c-ink-2)' }}>
                      {f.address}, {f.municipality}
                    </p>
                    <p style={{ margin: '4px 0 0', color: 'var(--c-muted)', fontSize: '.92rem' }}>
                      {f.hours} · {f.phone}
                      {f.waitMinutes !== null && ` · Uppskattad väntetid ${f.waitMinutes} min`}
                    </p>
                  </div>
                ))}
                {results.length === 0 && <div className="notice">Inga mottagningar matchar filtret.</div>}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

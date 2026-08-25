import { useState, type FormEvent } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { categories } from '../data/content';
import { useAuth } from '../services/auth';

export default function Header() {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();
  const { user, patient, signOut } = useAuth();
  const signedIn = user ?? patient;

  function onSearch(e: FormEvent) {
    e.preventDefault();
    navigate(`/sok?q=${encodeURIComponent(query)}`);
  }

  return (
    <header>
      <div className="topbar">
        <div className="wrap">
          <span className="topbar__region">
            Du har valt region <strong>Stockholms län</strong>
          </span>
          <span className="spacer" />
          <Link to="/for-vardpersonal">För vårdpersonal</Link>
          <Link to="/hitta-vard">Hitta vård</Link>
          {signedIn ? (
            <button
              type="button"
              onClick={signOut}
              style={{ background: 'none', border: 0, color: '#fff', cursor: 'pointer', font: 'inherit', textDecoration: 'underline' }}
            >
              Logga ut ({signedIn.name})
            </button>
          ) : (
            <Link to="/logga-in">Logga in</Link>
          )}
        </div>
      </div>

      <div className="masthead">
        <div className="wrap">
          <Link to="/" className="logo">
            1177<span>Vårdportalen</span>
          </Link>

          <form className="searchbar masthead__search" role="search" onSubmit={onSearch}>
            <label htmlFor="site-search" className="sr-only">
              Sök på symtom, besvär, sjukdom
            </label>
            <input
              id="site-search"
              type="search"
              placeholder="Sök på symtom, besvär, sjukdom"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="submit">Sök</button>
          </form>

          <div className="masthead__actions">
            <Link className="btn btn--ghost btn--sm" to="/hitta-vard">
              Hitta vård
            </Link>
            <Link
              className="btn btn--primary btn--sm"
              to={patient ? '/e-tjanster' : user ? '/for-vardpersonal' : '/logga-in'}
            >
              {patient ? 'E-tjänster' : user ? 'Journalföring' : 'Logga in'}
            </Link>
          </div>
        </div>
      </div>

      <nav className="mainnav" aria-label="Huvudmeny">
        <div className="wrap">
          <ul>
            {categories.map((c) => (
              <li key={c.slug}>
                <NavLink to={`/kategori/${c.slug}`} className={({ isActive }) => (isActive ? 'is-active' : '')}>
                  {c.title}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </header>
  );
}

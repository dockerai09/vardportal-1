import { BrowserRouter, Link, Route, Routes } from 'react-router-dom';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import ArticlePage from './pages/ArticlePage';
import SearchPage from './pages/SearchPage';
import FindCare from './pages/FindCare';
import Login from './pages/Login';
import EServices from './pages/EServices';
import Journalen from './pages/Journalen';
import JournalOverview from './pages/JournalOverview';
import EServicePlaceholder from './pages/EServicePlaceholder';
import Medications from './pages/Medications';
import Appointments from './pages/Appointments';
import LabResults from './pages/LabResults';
import Inbox from './pages/Inbox';
import Certificates from './pages/Certificates';
import SymptomGuide from './pages/SymptomGuide';
import Dashboard from './features/journalautomatisering/Dashboard';
import NewNote from './features/journalautomatisering/NewNote';
import LiveEncounter from './features/journalautomatisering/LiveEncounter';
import NoteEditor from './features/journalautomatisering/NoteEditor';
import { AuthProvider } from './services/auth';
import { NoteProvider } from './services/noteStore';
import { HealthProvider } from './services/healthStore';

function NotFound() {
  return (
    <div className="page wrap" style={{ maxWidth: 640 }}>
      <h1>Sidan hittades inte</h1>
      <p>Länken kan vara felaktig eller så har sidan tagits bort.</p>
      <Link className="btn btn--primary btn--sm" to="/">Till startsidan</Link>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <NoteProvider>
          <HealthProvider>
            <a className="skip-link" href="#main">Till sidans huvudinnehåll</a>
            <Header />
            <main id="main">
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/kategori/:slug" element={<CategoryPage />} />
                <Route path="/artikel/:slug" element={<ArticlePage />} />
                <Route path="/sok" element={<SearchPage />} />
                <Route path="/hitta-vard" element={<FindCare />} />
                <Route path="/symtomguide" element={<SymptomGuide />} />
                <Route path="/logga-in" element={<Login />} />
                <Route path="/e-tjanster" element={<EServices />} />
                <Route path="/e-tjanster/journalen" element={<Journalen />} />
                <Route path="/e-tjanster/journalen/oversikt" element={<JournalOverview />} />
                <Route path="/e-tjanster/inkorg" element={<Inbox />} />
                <Route path="/e-tjanster/bokade-tider" element={<Appointments />} />
                <Route path="/e-tjanster/provhantering" element={<LabResults />} />
                <Route path="/e-tjanster/stod-behandling" element={<EServicePlaceholder />} />
                <Route path="/e-tjanster/intyg" element={<Certificates />} />
                <Route path="/e-tjanster/ovriga-tjanster" element={<EServicePlaceholder />} />
                <Route path="/e-tjanster/lakemedel" element={<Medications />} />
                <Route path="/e-tjanster/installningar" element={<EServicePlaceholder />} />
                <Route path="/for-vardpersonal" element={<Dashboard />} />
                <Route path="/for-vardpersonal/ny" element={<NewNote />} />
                <Route path="/for-vardpersonal/samtal" element={<LiveEncounter />} />
                <Route path="/for-vardpersonal/anteckning/:id" element={<NoteEditor />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
            <Footer />
          </HealthProvider>
        </NoteProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

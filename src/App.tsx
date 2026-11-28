import { HashRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { LandingPage } from './pages/LandingPage';

function ComingSoonPage({ title }: { title: string }) {
  return (
    <section className="card stack">
      <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{title}</h1>
      <p className="muted" style={{ margin: 0 }}>
        This module is scheduled for the upcoming implementation phases once Firebase
        and on-device AI diagnostics are verified.
      </p>
    </section>
  );
}

export function App() {
  return (
    <HashRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/browse" element={<ComingSoonPage title="Browse & Search Items" />} />
          <Route path="/post" element={<ComingSoonPage title="Post Lost or Found Item" />} />
          <Route path="/items/:id" element={<ComingSoonPage title="Item Details" />} />
          <Route path="/matches" element={<ComingSoonPage title="Match Suggestions" />} />
          <Route path="/my-posts" element={<ComingSoonPage title="My Posts" />} />
          <Route path="/claims" element={<ComingSoonPage title="Claims" />} />
          <Route path="/chats" element={<ComingSoonPage title="Chats" />} />
          <Route path="/diagnostics" element={<DiagnosticsPage />} />
          <Route path="/privacy" element={<ComingSoonPage title="Privacy & Safety" />} />
        </Routes>
      </Layout>
    </HashRouter>
  );
}

export default App;

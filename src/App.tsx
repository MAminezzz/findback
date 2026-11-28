import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { BrowsePage } from './pages/BrowsePage';
import { ChatsPage } from './pages/ChatsPage';
import { ClaimsPage } from './pages/ClaimsPage';
import { DiagnosticsPage } from './pages/DiagnosticsPage';
import { ItemDetailPage } from './pages/ItemDetailPage';
import { LandingPage } from './pages/LandingPage';
import { MatchesPage } from './pages/MatchesPage';
import { MyPostsPage } from './pages/MyPostsPage';
import { PostItemPage } from './pages/PostItemPage';

function ComingSoonPage({ title }: { title: string }) {
  return (
    <section className="card stack">
      <h1 style={{ margin: 0, fontSize: '1.4rem' }}>{title}</h1>
      <p className="muted" style={{ margin: 0 }}>
        This module is being built in the next feature branch.
      </p>
    </section>
  );
}

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/post" element={<PostItemPage />} />
            <Route path="/items/:id" element={<ItemDetailPage />} />
            <Route path="/matches" element={<MatchesPage />} />
            <Route path="/my-posts" element={<MyPostsPage />} />
            <Route path="/claims" element={<ClaimsPage />} />
            <Route path="/chats" element={<ChatsPage />} />
            <Route path="/diagnostics" element={<DiagnosticsPage />} />
            <Route path="/privacy" element={<ComingSoonPage title="Privacy & Safety" />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;

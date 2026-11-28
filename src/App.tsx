import { lazy, Suspense } from 'react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { SkeletonCard } from './components/ui';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage })),
);
const BrowsePage = lazy(() =>
  import('./pages/BrowsePage').then((m) => ({ default: m.BrowsePage })),
);
const PostItemPage = lazy(() =>
  import('./pages/PostItemPage').then((m) => ({ default: m.PostItemPage })),
);
const ItemDetailPage = lazy(() =>
  import('./pages/ItemDetailPage').then((m) => ({ default: m.ItemDetailPage })),
);
const MatchesPage = lazy(() =>
  import('./pages/MatchesPage').then((m) => ({ default: m.MatchesPage })),
);
const MyPostsPage = lazy(() =>
  import('./pages/MyPostsPage').then((m) => ({ default: m.MyPostsPage })),
);
const ClaimsPage = lazy(() =>
  import('./pages/ClaimsPage').then((m) => ({ default: m.ClaimsPage })),
);
const ChatsPage = lazy(() =>
  import('./pages/ChatsPage').then((m) => ({ default: m.ChatsPage })),
);
const DiagnosticsPage = lazy(() =>
  import('./pages/DiagnosticsPage').then((m) => ({ default: m.DiagnosticsPage })),
);
const PrivacySafetyPage = lazy(() =>
  import('./pages/PrivacySafetyPage').then((m) => ({
    default: m.PrivacySafetyPage,
  })),
);

export function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Layout>
          <Suspense
            fallback={
              <div className="grid-2" aria-label="Loading page">
                <SkeletonCard />
                <SkeletonCard />
              </div>
            }
          >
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
              <Route path="/privacy" element={<PrivacySafetyPage />} />
            </Routes>
          </Suspense>
        </Layout>
      </HashRouter>
    </AuthProvider>
  );
}

export default App;

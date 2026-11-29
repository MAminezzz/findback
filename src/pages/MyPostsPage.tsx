import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderHeart, PlusCircle, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { deleteItemPost, listItemsByOwner } from '../lib/firestore';
import { EmptyState } from '../components/ui';
import type { Item } from '../types/models';

export function MyPostsPage() {
  const { user, signInWithGoogle } = useAuth();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    void listItemsByOwner(user.uid)
      .then((data) => {
        if (active) {
          setItems(data);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load posts.');
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [user]);

  const handleDelete = async (itemId: string) => {
    setError(null);
    try {
      await deleteItemPost(itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete item.');
    }
  };

  if (!user) {
    return (
      <section className="card stack">
        <h1 style={{ margin: 0 }}>My Posts</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sign in with Google to view, edit, or delete your lost and found posts.
        </p>
        <div>
          <button type="button" className="btn" onClick={() => void signInWithGoogle()}>
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="stack">
      <header className="page-header">
        <div className="row">
          <span className="icon-medallion">
            <FolderHeart size={20} aria-hidden="true" />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.45rem' }}>My Posts</h1>
            <p className="muted" style={{ margin: 0 }}>
              Edit details, mark items as returned, or delete your listings.
            </p>
          </div>
        </div>
        <Link to="/post" className="btn">
          <PlusCircle size={16} aria-hidden="true" />
          Post New Item
        </Link>
      </header>

      {error && <div className="alert alert-danger">{error}</div>}
      {loading && <div className="card muted">Loading your posts...</div>}

      {!loading && items.length === 0 && (
        <EmptyState
          icon={<FolderHeart size={22} aria-hidden="true" />}
          title="No posts yet"
          description="You have not posted any lost or found items yet."
          action={
            <Link to="/post" className="btn">
              Create your first post
            </Link>
          }
        />
      )}

      <div className="grid-2">
        {items.map((item) => (
          <article key={item.id} className="card stack">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className={item.type === 'found' ? 'badge badge-device' : 'badge badge-warn'}>
                {item.type}
              </span>
              <span className="badge badge-muted">{item.status}</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
              <Link to={`/items/${item.id}`}>{item.title}</Link>
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              {item.campusArea} &middot; {item.date}
            </p>
            <div className="row">
              <Link to={`/items/${item.id}`} className="btn btn-secondary">
                View / Edit
              </Link>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => void handleDelete(item.id)}
              >
                <Trash2 size={15} aria-hidden="true" />
                Delete
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}

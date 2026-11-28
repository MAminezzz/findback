import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { createItemPost } from '../lib/firestore';
import type { ItemCategory, ItemType } from '../types/models';

const CATEGORIES: ItemCategory[] = [
  'electronics',
  'keys',
  'bags',
  'clothing',
  'books',
  'accessories',
  'sports',
  'other',
];

export function PostItemPage() {
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [type, setType] = useState<ItemType>('lost');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategory>('electronics');
  const [color, setColor] = useState('');
  const [campusArea, setCampusArea] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');
  const [questions, setQuestions] = useState<string[]>([
    'What unique mark, sticker, or detail helps identify this item?',
  ]);
  const [expectedDetails, setExpectedDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="card stack">
        <h1 style={{ margin: 0 }}>Post a Lost or Found Item</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sign in with your Google account to post an item and manage ownership claims.
        </p>
        <div>
          <button
            type="button"
            className="btn"
            onClick={() => void signInWithGoogle()}
          >
            Sign in with Google
          </button>
        </div>
      </section>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      return;
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      return;
    }
    if (campusArea.trim().length < 2) {
      setError('Please enter an approximate campus area.');
      return;
    }

    setSubmitting(true);
    try {
      const id = await createItemPost({
        ownerUid: user.uid,
        ownerName: user.displayName ?? 'Campus Student',
        type,
        title,
        category,
        color: color || 'unspecified',
        description,
        campusArea,
        date,
        questions: type === 'found' ? questions : [],
        expectedDetails: type === 'found' ? expectedDetails : undefined,
      });
      navigate(`/items/${id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to publish post.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="card stack" onSubmit={(e) => void handleSubmit(e)}>
      <h1 style={{ margin: 0 }}>Post a Lost or Found Item</h1>
      <p className="muted" style={{ margin: 0 }}>
        Use an approximate campus area (e.g., &ldquo;Science Library&rdquo;). Never
        post personal phone numbers, emails, or ID card numbers publicly.
      </p>

      {error && <div className="alert alert-danger">{error}</div>}

      <div className="grid-2">
        <div className="field">
          <label htmlFor="post-type">Post Type</label>
          <select
            id="post-type"
            className="select"
            value={type}
            onChange={(e) => setType(e.target.value as ItemType)}
          >
            <option value="lost">Lost (I lost this item)</option>
            <option value="found">Found (I found this item)</option>
          </select>
        </div>

        <div className="field">
          <label htmlFor="post-category">Category</label>
          <select
            id="post-category"
            className="select"
            value={category}
            onChange={(e) => setCategory(e.target.value as ItemCategory)}
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="field">
        <label htmlFor="post-title">Title</label>
        <input
          id="post-title"
          className="input"
          required
          minLength={3}
          maxLength={120}
          placeholder="e.g., Navy backpack with physics notebook"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      <div className="grid-2">
        <div className="field">
          <label htmlFor="post-color">Primary Color</label>
          <input
            id="post-color"
            className="input"
            required
            maxLength={40}
            placeholder="e.g., black, navy blue, silver"
            value={color}
            onChange={(e) => setColor(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="post-area">Approximate Campus Area</label>
          <input
            id="post-area"
            className="input"
            required
            minLength={2}
            maxLength={100}
            placeholder="e.g., Engineering Building, Cafeteria"
            value={campusArea}
            onChange={(e) => setCampusArea(e.target.value)}
          />
        </div>
      </div>

      <div className="field" style={{ maxWidth: '240px' }}>
        <label htmlFor="post-date">Date Lost / Found</label>
        <input
          id="post-date"
          type="date"
          className="input"
          required
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </div>

      <div className="field">
        <label htmlFor="post-description">Description</label>
        <textarea
          id="post-description"
          className="textarea"
          rows={4}
          required
          minLength={5}
          maxLength={1500}
          placeholder="Describe visible traits without revealing private proof details if you found it."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {type === 'found' && (
        <section className="card stack" style={{ background: 'var(--bg)' }}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
            Ownership Verification (Found Items)
          </h2>
          <p className="muted" style={{ margin: 0 }}>
            Public questions are shown to claimants. Private expected details are
            stored in <code className="mono">itemSecrets</code> and readable only by you.
          </p>

          <div className="stack" style={{ gap: '0.5rem' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <strong>Public Verification Questions (max 5)</strong>
              {questions.length < 5 && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setQuestions((prev) => [...prev, ''])}
                >
                  <PlusCircle size={15} aria-hidden="true" />
                  Add Question
                </button>
              )}
            </div>
            {questions.map((q, idx) => (
              <div key={idx} className="row">
                <input
                  className="input"
                  style={{ flex: 1 }}
                  aria-label={`Verification question ${idx + 1}`}
                  maxLength={200}
                  value={q}
                  placeholder={`Question ${idx + 1}`}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? e.target.value : item)),
                    )
                  }
                />
                {questions.length > 1 && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    aria-label={`Remove question ${idx + 1}`}
                    onClick={() =>
                      setQuestions((prev) => prev.filter((_, i) => i !== idx))
                    }
                  >
                    <Trash2 size={15} aria-hidden="true" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <div className="field">
            <label htmlFor="post-secret">
              Private Expected Details (Only Visible to You)
            </label>
            <textarea
              id="post-secret"
              className="textarea"
              rows={2}
              maxLength={2000}
              placeholder="e.g., Green star sticker inside the case, keychain has 3 keys..."
              value={expectedDetails}
              onChange={(e) => setExpectedDetails(e.target.value)}
            />
          </div>
        </section>
      )}

      <div className="row">
        <button type="submit" className="btn" disabled={submitting}>
          {submitting ? 'Publishing...' : 'Publish Item'}
        </button>
      </div>
    </form>
  );
}

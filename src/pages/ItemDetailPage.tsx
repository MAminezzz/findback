import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Flag, GitCompare, Lock, Pencil, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import {
  createReport,
  deleteItemPost,
  getItemById,
  getItemSecret,
  submitClaim,
  updateItemPost,
} from '../lib/firestore';
import { toFriendlyError } from '../lib/errors';
import type { Item, ItemCategory } from '../types/models';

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

export function ItemDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user, signInWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [item, setItem] = useState<Item | null>(null);
  const [secretText, setSecretText] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCategory, setEditCategory] = useState<ItemCategory>('other');
  const [editColor, setEditColor] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editDate, setEditDate] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editStatus, setEditStatus] = useState<'active' | 'returned'>('active');

  const [answers, setAnswers] = useState<string[]>([]);
  const [claiming, setClaiming] = useState(false);

  const [showReport, setShowReport] = useState(false);
  const [reportReason, setReportReason] = useState('');

  useEffect(() => {
    if (!id) return;
    let active = true;
    void getItemById(id)
      .then(async (found) => {
        if (!active) return;
        setItem(found);
        if (found) {
          setEditTitle(found.title);
          setEditCategory(found.category);
          setEditColor(found.color);
          setEditArea(found.campusArea);
          setEditDate(found.date);
          setEditDescription(found.description);
          setEditStatus(found.status);
          setAnswers(found.questions.map(() => ''));
          if (user && found.ownerUid === user.uid) {
            const secret = await getItemSecret(found.id).catch(() => null);
            if (active && secret) {
              setSecretText(secret.expectedDetails);
            }
          }
        }
        setLoading(false);
      })
      .catch((err) => {
        if (active) {
          setError(
            toFriendlyError(err, 'Could not load this item. Please try again.'),
          );
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [id, user]);

  if (loading) {
    return <div className="card muted">Loading item details...</div>;
  }

  if (!item) {
    return (
      <div className="card stack">
        <h1 style={{ margin: 0 }}>Item not found</h1>
        <p className="muted" style={{ margin: 0 }}>
          This post may have been removed or does not exist.
        </p>
        <div>
          <Link to="/browse" className="btn btn-secondary">
            Back to browse
          </Link>
        </div>
      </div>
    );
  }

  const isOwner = Boolean(user && user.uid === item.ownerUid);

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    try {
      await updateItemPost(
        item,
        {
          title: editTitle,
          category: editCategory,
          color: editColor,
          campusArea: editArea,
          date: editDate,
          description: editDescription,
          questions: item.questions,
          status: editStatus,
        },
        item.type === 'found' ? secretText : undefined,
      );
      setItem({
        ...item,
        title: editTitle.trim(),
        category: editCategory,
        color: editColor.trim(),
        campusArea: editArea.trim(),
        date: editDate,
        description: editDescription.trim(),
        status: editStatus,
        updatedAt: Date.now(),
      });
      setEditing(false);
      setNotice('Your post has been updated.');
    } catch (err) {
      setError(
        toFriendlyError(err, 'Could not save your changes. Please try again.'),
      );
    }
  };

  const handleDelete = async () => {
    setError(null);
    try {
      await deleteItemPost(item.id);
      navigate('/my-posts');
    } catch (err) {
      setError(
        toFriendlyError(err, 'Could not delete this post. Please try again.'),
      );
    }
  };

  const handleClaimSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    setNotice(null);
    setClaiming(true);
    try {
      await submitClaim({
        item,
        claimantUid: user.uid,
        claimantName: user.displayName ?? 'Campus Student',
        answers,
      });
      setNotice(
        'Claim submitted. The finder will review your answers—check the Claims page for updates.',
      );
    } catch (err) {
      setError(
        toFriendlyError(
          err,
          'Could not submit your claim. You may have already claimed this item.',
        ),
      );
    } finally {
      setClaiming(false);
    }
  };

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setError(null);
    try {
      await createReport({
        reporterUid: user.uid,
        targetType: 'item',
        targetId: item.id,
        reason: reportReason,
      });
      setShowReport(false);
      setReportReason('');
      setNotice('Thank you. Your report has been submitted.');
    } catch (err) {
      setError(
        toFriendlyError(err, 'Could not submit report. Please try again.'),
      );
    }
  };

  return (
    <div className="stack">
      {error && <div className="alert alert-danger">{error}</div>}
      {notice && <div className="alert alert-success">{notice}</div>}

      <article className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <span className={item.type === 'found' ? 'badge badge-found' : 'badge badge-lost'}>
              {item.type === 'found' ? 'Found item' : 'Lost item'}
            </span>
            <span className={item.status === 'returned' ? 'badge badge-muted' : 'badge badge-cloud'}>
              {item.status === 'returned' ? 'Returned' : 'Active'}
            </span>
          </div>
          <span className="muted">Posted by {item.ownerName}</span>
        </div>

        {item.thumbnailDataUrl && (
          <img
            src={item.thumbnailDataUrl}
            alt={item.title}
            style={{
              maxWidth: '460px',
              width: '100%',
              borderRadius: '12px',
              border: '1px solid var(--border)',
            }}
          />
        )}

        {!editing ? (
          <>
            <h1 style={{ margin: 0 }}>{item.title}</h1>
            <p style={{ margin: 0 }}>{item.description}</p>
            <div className="row muted">
              <span>Category: {item.category}</span>
              <span>&middot;</span>
              <span>Color: {item.color}</span>
              <span>&middot;</span>
              <span>Area: {item.campusArea}</span>
              <span>&middot;</span>
              <span>Date: {item.date}</span>
            </div>

            {isOwner && item.type === 'found' && (
              <div className="alert alert-info stack" style={{ gap: '0.35rem' }}>
                <div className="row">
                  <Lock size={16} aria-hidden="true" />
                  <strong>Private proof notes (only you can see this)</strong>
                </div>
                <span>{secretText || 'No private notes added.'}</span>
              </div>
            )}

            <div className="row">
              {item.status === 'active' && (
                <Link to={`/matches?itemId=${item.id}`} className="btn">
                  <GitCompare size={15} aria-hidden="true" />
                  Find possible matches
                </Link>
              )}
              {isOwner && (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setEditing(true)}
                  >
                    <Pencil size={15} aria-hidden="true" />
                    Edit post
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger"
                    onClick={() => void handleDelete()}
                  >
                    <Trash2 size={15} aria-hidden="true" />
                    Delete post
                  </button>
                </>
              )}
              {user && !isOwner && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowReport((v) => !v)}
                >
                  <Flag size={15} aria-hidden="true" />
                  Report post
                </button>
              )}
            </div>
          </>
        ) : (
          <form className="stack" onSubmit={(e) => void handleSaveEdit(e)}>
            <div className="field">
              <label htmlFor="edit-title">Title</label>
              <input
                id="edit-title"
                className="input"
                required
                minLength={3}
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
              />
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="edit-category">Category</label>
                <select
                  id="edit-category"
                  className="select"
                  value={editCategory}
                  onChange={(e) => setEditCategory(e.target.value as ItemCategory)}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="field">
                <label htmlFor="edit-status">Status</label>
                <select
                  id="edit-status"
                  className="select"
                  value={editStatus}
                  onChange={(e) =>
                    setEditStatus(e.target.value as 'active' | 'returned')
                  }
                >
                  <option value="active">Active</option>
                  <option value="returned">Returned</option>
                </select>
              </div>
            </div>
            <div className="grid-2">
              <div className="field">
                <label htmlFor="edit-color">Color</label>
                <input
                  id="edit-color"
                  className="input"
                  required
                  value={editColor}
                  onChange={(e) => setEditColor(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="edit-area">Campus area</label>
                <input
                  id="edit-area"
                  className="input"
                  required
                  value={editArea}
                  onChange={(e) => setEditArea(e.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="edit-date">Date</label>
              <input
                id="edit-date"
                type="date"
                className="input"
                required
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="edit-desc">Description</label>
              <textarea
                id="edit-desc"
                className="textarea"
                rows={3}
                required
                minLength={5}
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
              />
            </div>
            {item.type === 'found' && (
              <div className="field">
                <label htmlFor="edit-secret">Private proof notes</label>
                <textarea
                  id="edit-secret"
                  className="textarea"
                  rows={2}
                  value={secretText}
                  onChange={(e) => setSecretText(e.target.value)}
                />
              </div>
            )}
            <div className="row">
              <button type="submit" className="btn">
                Save changes
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </article>

      {showReport && user && (
        <form className="card stack" onSubmit={(e) => void handleReportSubmit(e)}>
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>Report this post</h2>
          <div className="field">
            <label htmlFor="report-reason">Reason</label>
            <textarea
              id="report-reason"
              className="textarea"
              rows={2}
              required
              minLength={5}
              maxLength={500}
              placeholder="Tell us why this post should be reviewed..."
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
            />
          </div>
          <div className="row">
            <button type="submit" className="btn btn-danger">
              Submit report
            </button>
          </div>
        </form>
      )}

      {item.type === 'found' && item.status === 'active' && !isOwner && (
        <section className="card stack">
          <div className="row">
            <ShieldCheck size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>
              Is this yours? Verify ownership
            </h2>
          </div>

          {!user ? (
            <div className="row">
              <span className="muted">
                Sign in with Google to answer the finder&apos;s questions.
              </span>
              <button
                type="button"
                className="btn"
                onClick={() => void signInWithGoogle()}
              >
                Sign in to continue
              </button>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => void handleClaimSubmit(e)}>
              {item.questions.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  Submit a claim request to verify ownership with the finder.
                </p>
              ) : (
                item.questions.map((q, idx) => (
                  <div key={idx} className="field">
                    <label htmlFor={`claim-q-${idx}`}>{q}</label>
                    <input
                      id={`claim-q-${idx}`}
                      className="input"
                      required
                      maxLength={300}
                      value={answers[idx] ?? ''}
                      onChange={(e) =>
                        setAnswers((prev) =>
                          prev.map((a, i) => (i === idx ? e.target.value : a)),
                        )
                      }
                    />
                  </div>
                ))
              )}
              <div>
                <button type="submit" className="btn" disabled={claiming}>
                  {claiming ? 'Submitting...' : 'Submit claim'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

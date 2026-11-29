import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { InferenceSource } from 'firebase/ai';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  PlusCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import { createItemPost } from '../lib/firestore';
import type { FlattenedImage } from '../lib/imagePipeline';
import {
  describeApprovedPhoto,
  formatAIError,
  STATIC_QUESTION_TEMPLATES,
  suggestOwnershipQuestionsOnDevice,
} from '../lib/aiTasks';
import { PhotoBlurEditor } from '../components/PhotoBlurEditor';
import { InferenceBadge } from '../components/InferenceBadge';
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

  const [step, setStep] = useState<1 | 2 | 3>(1);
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

  const [approvedPhoto, setApprovedPhoto] = useState<FlattenedImage | null>(null);
  const [aiDescLoading, setAiDescLoading] = useState(false);
  const [aiDescSource, setAiDescSource] = useState<InferenceSource | undefined>(
    undefined,
  );
  const [aiDescRan, setAiDescRan] = useState(false);
  const [aiDescError, setAiDescError] = useState<string | null>(null);

  const [aiQLoading, setAiQLoading] = useState(false);
  const [aiQSource, setAiQSource] = useState<InferenceSource | undefined>(undefined);
  const [aiQRan, setAiQRan] = useState(false);
  const [aiQError, setAiQError] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!user) {
    return (
      <section className="card stack">
        <h1 style={{ margin: 0 }}>Post a Lost or Found Item</h1>
        <p className="muted" style={{ margin: 0 }}>
          Sign in with your Google account to post an item, protect photos locally,
          and manage ownership claims.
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

  const handleDescribeApprovedPhoto = async () => {
    if (!approvedPhoto) return;
    setAiDescError(null);
    setAiDescLoading(true);
    try {
      const suggestion = await describeApprovedPhoto(
        approvedPhoto.base64,
        approvedPhoto.mimeType,
      );
      setTitle(suggestion.title);
      setCategory(suggestion.category);
      setColor(suggestion.color);
      setDescription(suggestion.description);
      setAiDescSource(suggestion.inferenceSource);
      setAiDescRan(true);
    } catch (err) {
      setAiDescError(formatAIError(err));
    } finally {
      setAiDescLoading(false);
    }
  };

  const handleSuggestQuestions = async () => {
    setAiQError(null);
    if (title.trim().length < 3) {
      setAiQError('Enter a short title first so the on-device model has context.');
      return;
    }
    setAiQLoading(true);
    try {
      const result = await suggestOwnershipQuestionsOnDevice(
        title,
        description || title,
      );
      setQuestions(result.questions);
      setAiQSource(result.inferenceSource);
      setAiQRan(true);
    } catch (err) {
      setAiQError(
        `${formatAIError(err)} You can insert static templates below instead.`,
      );
    } finally {
      setAiQLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (title.trim().length < 3) {
      setError('Title must be at least 3 characters.');
      setStep(2);
      return;
    }
    if (description.trim().length < 5) {
      setError('Description must be at least 5 characters.');
      setStep(2);
      return;
    }
    if (campusArea.trim().length < 2) {
      setError('Please enter an approximate campus area.');
      setStep(2);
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
        thumbnailDataUrl: approvedPhoto?.dataUrl,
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
    <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
      <div className="card stack">
        <div>
          <h1 style={{ margin: 0 }}>Post a Lost or Found Item</h1>
          <p className="muted" style={{ margin: 0 }}>
            Follow the 3 guided steps. Photos are checked locally and blurred before
            any upload.
          </p>
        </div>

        <div className="stepper" role="tablist" aria-label="Post item steps">
          <button
            type="button"
            role="tab"
            aria-selected={step === 1}
            className={`step-pill ${step === 1 ? 'active' : step > 1 ? 'done' : ''}`}
            onClick={() => setStep(1)}
          >
            <span>1. Type &amp; Photo Privacy</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === 2}
            className={`step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}
            onClick={() => setStep(2)}
          >
            <span>2. Details &amp; AI Draft</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === 3}
            className={`step-pill ${step === 3 ? 'active' : ''}`}
            onClick={() => setStep(3)}
          >
            <span>3. Verify &amp; Review</span>
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {step === 1 && (
          <div className="stack">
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

            <PhotoBlurEditor onPhotoApproved={setApprovedPhoto} />

            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setStep(2)}>
                Next: Item Details
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="stack">
            {approvedPhoto && (
              <div className="alert alert-info stack" style={{ gap: '0.6rem' }}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>AI Editable Draft from Approved Photo</strong>
                  {aiDescRan && <InferenceBadge source={aiDescSource} />}
                </div>
                <div className="row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={aiDescLoading}
                    onClick={() => void handleDescribeApprovedPhoto()}
                  >
                    <Sparkles size={16} aria-hidden="true" />
                    {aiDescLoading
                      ? 'Generating Editable Draft...'
                      : 'AI Fill Editable Details'}
                  </button>
                </div>
              </div>
            )}
            {aiDescError && <div className="alert alert-warn">{aiDescError}</div>}

            <div className="field">
              <label htmlFor="post-title">Title (Always Editable)</label>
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

            <div className="grid-3">
              <div className="field">
                <label htmlFor="post-color">Primary Color</label>
                <input
                  id="post-color"
                  className="input"
                  required
                  maxLength={40}
                  placeholder="e.g., black, navy blue"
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
                  placeholder="e.g., Science Library"
                  value={campusArea}
                  onChange={(e) => setCampusArea(e.target.value)}
                />
              </div>

              <div className="field">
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
            </div>

            <div className="field">
              <label htmlFor="post-description">Description (Always Editable)</label>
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

            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(1)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back
              </button>
              <button type="button" className="btn" onClick={() => setStep(3)}>
                Next: Verification &amp; Review
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            {type === 'found' && (
              <section className="card stack" style={{ background: 'var(--surface-muted)' }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                  Ownership Verification (Found Items)
                </h2>
                <p className="muted" style={{ margin: 0 }}>
                  Public questions are shown to claimants. Private expected details
                  live in <code className="mono">itemSecrets</code> and are readable
                  only by you.
                </p>

                <div className="row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={aiQLoading}
                    onClick={() => void handleSuggestQuestions()}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    {aiQLoading
                      ? 'Suggesting On-Device...'
                      : 'Suggest Questions (On-Device Only)'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setQuestions([...STATIC_QUESTION_TEMPLATES])}
                  >
                    Use Manual Templates
                  </button>
                  {aiQRan && <InferenceBadge source={aiQSource} />}
                </div>
                {aiQError && <div className="alert alert-warn">{aiQError}</div>}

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

            <section className="alert alert-info stack" style={{ gap: '0.45rem' }}>
              <div className="row">
                <CheckCircle2 size={17} aria-hidden="true" />
                <strong>Review Before Publishing</strong>
              </div>
              <div>
                <strong>Type:</strong> {type.toUpperCase()} &middot;{' '}
                <strong>Category:</strong> {category} &middot;{' '}
                <strong>Color:</strong> {color || '(missing)'}
              </div>
              <div>
                <strong>Title:</strong> {title || '(missing)'}
              </div>
              <div>
                <strong>Area &amp; Date:</strong> {campusArea || '(missing)'} &middot; {date}
              </div>
              <div>
                <strong>Photo:</strong>{' '}
                {approvedPhoto
                  ? `Blurred EXIF-free JPEG (${Math.round(approvedPhoto.byteSize / 1024)} KB)`
                  : 'No photo attached'}
              </div>
            </section>

            <div className="row" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setStep(2)}
              >
                <ArrowLeft size={16} aria-hidden="true" />
                Back
              </button>
              <button type="submit" className="btn" disabled={submitting}>
                {submitting ? 'Publishing...' : 'Publish Item'}
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}

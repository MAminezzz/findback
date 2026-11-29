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
import { toFriendlyError } from '../lib/errors';
import { PhotoBlurEditor } from '../components/PhotoBlurEditor';
import { InferenceBadge } from '../components/InferenceBadge';
import { SignInGate } from '../components/ui';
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
      <SignInGate
        title="Sign in to continue"
        description="Sign in with your Google account to post a lost or found item on campus."
        onSignIn={() => void signInWithGoogle()}
      />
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
      setAiQError('Enter a short title first so we can suggest helpful questions.');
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
        `${formatAIError(err)} You can insert suggested templates below.`,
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
      setError(
        toFriendlyError(err, 'Could not publish your post. Please try again.'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="stack" onSubmit={(e) => void handleSubmit(e)}>
      <div className="card stack">
        <div>
          <h1 style={{ margin: 0 }}>Post an item</h1>
          <p className="muted" style={{ margin: 0 }}>
            Share what you lost or found. Avoid posting phone numbers, email
            addresses, or ID numbers.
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
            <span>1. Type &amp; photo</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === 2}
            className={`step-pill ${step === 2 ? 'active' : step > 2 ? 'done' : ''}`}
            onClick={() => setStep(2)}
          >
            <span>2. Item details</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={step === 3}
            className={`step-pill ${step === 3 ? 'active' : ''}`}
            onClick={() => setStep(3)}
          >
            <span>3. Verify &amp; review</span>
          </button>
        </div>

        {error && <div className="alert alert-danger">{error}</div>}

        {step === 1 && (
          <div className="stack">
            <div className="grid-2">
              <div className="field">
                <label htmlFor="post-type">Post type</label>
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
                Next: Item details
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
                  <strong>Draft details from your photo (always editable)</strong>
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
                      ? 'Drafting details...'
                      : 'Fill details from photo'}
                  </button>
                </div>
              </div>
            )}
            {aiDescError && <div className="alert alert-warn">{aiDescError}</div>}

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

            <div className="grid-3">
              <div className="field">
                <label htmlFor="post-color">Primary color</label>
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
                <label htmlFor="post-area">Approximate campus area</label>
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
                <label htmlFor="post-date">Date</label>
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
                Next: Verify &amp; review
                <ArrowRight size={16} aria-hidden="true" />
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="stack">
            {type === 'found' && (
              <section className="surface-panel stack">
                <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
                  Ownership verification
                </h2>
                <p className="muted" style={{ margin: 0 }}>
                  Ask claimants a couple of questions. Your private proof notes
                  below are visible only to you.
                </p>

                <div className="row">
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={aiQLoading}
                    onClick={() => void handleSuggestQuestions()}
                  >
                    <Sparkles size={15} aria-hidden="true" />
                    {aiQLoading ? 'Suggesting...' : 'Suggest questions'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setQuestions([...STATIC_QUESTION_TEMPLATES])}
                  >
                    Use sample templates
                  </button>
                  {aiQRan && <InferenceBadge source={aiQSource} />}
                </div>
                {aiQError && <div className="alert alert-warn">{aiQError}</div>}

                <div className="stack" style={{ gap: '0.5rem' }}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <strong>Public questions for claimants (max 5)</strong>
                    {questions.length < 5 && (
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setQuestions((prev) => [...prev, ''])}
                      >
                        <PlusCircle size={15} aria-hidden="true" />
                        Add question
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
                    Private proof notes (only you can see this)
                  </label>
                  <textarea
                    id="post-secret"
                    className="textarea"
                    rows={2}
                    maxLength={2000}
                    placeholder="e.g., Green star sticker inside the case, 3 keys on the ring..."
                    value={expectedDetails}
                    onChange={(e) => setExpectedDetails(e.target.value)}
                  />
                </div>
              </section>
            )}

            <section className="alert alert-info stack" style={{ gap: '0.45rem' }}>
              <div className="row">
                <CheckCircle2 size={17} aria-hidden="true" />
                <strong>Review before publishing</strong>
              </div>
              <div>
                <strong>Type:</strong> {type} &middot;{' '}
                <strong>Category:</strong> {category} &middot;{' '}
                <strong>Color:</strong> {color || '(missing)'}
              </div>
              <div>
                <strong>Title:</strong> {title || '(missing)'}
              </div>
              <div>
                <strong>Area &amp; date:</strong> {campusArea || '(missing)'} &middot; {date}
              </div>
              <div>
                <strong>Photo:</strong>{' '}
                {approvedPhoto ? 'Blurred photo attached' : 'No photo attached'}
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
                {submitting ? 'Publishing...' : 'Publish item'}
              </button>
            </div>
          </div>
        )}
      </div>
    </form>
  );
}

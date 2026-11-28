import { useEffect, useState, type ChangeEvent } from 'react';
import { InferenceMode, InferenceSource } from 'firebase/ai';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Download,
  Image as ImageIcon,
  RefreshCw,
} from 'lucide-react';
import {
  checkOnDeviceAvailability,
  createMultimodalHybridModel,
  createTextHybridModel,
  runOnDeviceBrowserDirectTest,
  type OnDeviceAvailability,
} from '../lib/ai';
import { isAppCheckConfigured, isFirebaseConfigured } from '../lib/firebase';
import { InferenceBadge } from '../components/InferenceBadge';

interface RunResult {
  text: string;
  inferenceSource: InferenceSource | undefined;
  latencyMs: number;
  modeUsed: InferenceMode;
}

function createSyntheticTestImageDataUrl(): {
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
} {
  const canvas = document.createElement('canvas');
  canvas.width = 480;
  canvas.height = 320;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(0, 0, 480, 320);

    // Draw a stylized blue water bottle on a desk
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(40, 235, 400, 30);

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(195, 85, 90, 155);

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(212, 60, 56, 25);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText('CAMPUS', 204, 165);
  }
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
  const base64 = dataUrl.split(',')[1] ?? '';
  return { dataUrl, base64, mimeType: 'image/jpeg' };
}

function fileToJpegBase64(file: File): Promise<{
  dataUrl: string;
  base64: string;
  mimeType: 'image/jpeg';
}> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxSide = 640;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          throw new Error('Could not create canvas context.');
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
        const base64 = dataUrl.split(',')[1] ?? '';
        resolve({ dataUrl, base64, mimeType: 'image/jpeg' });
      } catch (err) {
        reject(err);
      } finally {
        URL.revokeObjectURL(url);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load selected image.'));
    };
    img.src = url;
  });
}

export function DiagnosticsPage() {
  const [textAvailability, setTextAvailability] =
    useState<OnDeviceAvailability>('unavailable');
  const [imageAvailability, setImageAvailability] =
    useState<OnDeviceAvailability>('unavailable');
  const [checking, setChecking] = useState(false);

  const [initializing, setInitializing] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [initMessage, setInitMessage] = useState<string | null>(null);
  const [initError, setInitError] = useState<string | null>(null);

  const [textPrompt, setTextPrompt] = useState(
    'A student found a black leather wallet near the library entrance. List 2 short ownership verification questions.',
  );
  const [textMode, setTextMode] = useState<InferenceMode>(
    InferenceMode.ONLY_ON_DEVICE,
  );
  const [textLoading, setTextLoading] = useState(false);
  const [textResult, setTextResult] = useState<RunResult | null>(null);
  const [textError, setTextError] = useState<string | null>(null);

  const [testImage, setTestImage] = useState<{
    dataUrl: string;
    base64: string;
    mimeType: 'image/jpeg';
  } | null>(null);
  const [imageMode, setImageMode] = useState<InferenceMode>(
    InferenceMode.ONLY_ON_DEVICE,
  );
  const [imageLoading, setImageLoading] = useState(false);
  const [imageResult, setImageResult] = useState<RunResult | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);

  const refreshAvailability = async () => {
    setChecking(true);
    try {
      const [textStatus, imgStatus] = await Promise.all([
        checkOnDeviceAvailability(false),
        checkOnDeviceAvailability(true),
      ]);
      setTextAvailability(textStatus);
      setImageAvailability(imgStatus);
    } finally {
      setChecking(false);
    }
  };

  useEffect(() => {
    let active = true;
    void Promise.all([
      checkOnDeviceAvailability(false),
      checkOnDeviceAvailability(true),
    ]).then(([textStatus, imgStatus]) => {
      if (!active) return;
      setTextAvailability(textStatus);
      setImageAvailability(imgStatus);
    });
    return () => {
      active = false;
    };
  }, []);

  const [directLoading, setDirectLoading] = useState(false);
  const [directOutput, setDirectOutput] = useState<string | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);

  const handleRunDirectBrowserTest = async (withImage: boolean) => {
    setDirectError(null);
    setDirectOutput(null);
    setDirectLoading(true);
    try {
      const img = withImage ? testImage ?? createSyntheticTestImageDataUrl() : undefined;
      if (withImage && !testImage && img) {
        setTestImage(img);
      }
      const prompt = withImage
        ? 'Describe the object in this image in 1-2 short sentences.'
        : textPrompt;
      const out = await runOnDeviceBrowserDirectTest(
        prompt,
        img ? { mimeType: img.mimeType, data: img.base64 } : undefined,
      );
      setDirectOutput(out);
      await refreshAvailability();
    } catch (err) {
      setDirectError(
        err instanceof Error ? err.message : 'Direct browser LanguageModel test failed.',
      );
    } finally {
      setDirectLoading(false);
    }
  };

  const handleInitializeDeviceModel = async () => {
    setInitError(null);
    setInitMessage(null);
    setDownloadProgress(0);
    setInitializing(true);
    try {
      const model = createMultimodalHybridModel(InferenceMode.ONLY_ON_DEVICE);
      if (!model) {
        throw new Error(
          'Firebase is not configured yet (.env.local missing VITE_FIREBASE_* values). Add Firebase config first so firebase/ai can initialize.',
        );
      }
      await model.initializeDeviceModel((progress) => {
        setDownloadProgress(Math.round(progress * 100));
      });
      setDownloadProgress(100);
      setInitMessage('On-device model initialized and ready.');
      await refreshAvailability();
    } catch (err) {
      setInitError(
        err instanceof Error ? err.message : 'Failed to initialize on-device model.',
      );
    } finally {
      setInitializing(false);
    }
  };

  const handleRunTextTest = async () => {
    setTextError(null);
    setTextResult(null);
    setTextLoading(true);
    const started = performance.now();
    try {
      const model = createTextHybridModel(textMode);
      if (!model) {
        throw new Error(
          'Firebase is not configured yet. Add VITE_FIREBASE_* values in .env.local or GitHub Actions variables.',
        );
      }
      const res = await model.generateContent(textPrompt);
      setTextResult({
        text: res.response.text(),
        inferenceSource: res.response.inferenceSource,
        latencyMs: Math.round(performance.now() - started),
        modeUsed: textMode,
      });
    } catch (err) {
      setTextError(
        err instanceof Error ? err.message : 'Text inference failed.',
      );
    } finally {
      setTextLoading(false);
    }
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageError(null);
    try {
      const converted = await fileToJpegBase64(file);
      setTestImage(converted);
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Could not prepare test image.',
      );
    }
  };

  const handleGenerateSampleImage = () => {
    setImageError(null);
    setTestImage(createSyntheticTestImageDataUrl());
  };

  const handleRunImageTest = async () => {
    if (!testImage) {
      setImageError('Generate the sample image or choose a photo first.');
      return;
    }
    setImageError(null);
    setImageResult(null);
    setImageLoading(true);
    const started = performance.now();
    try {
      const model = createMultimodalHybridModel(imageMode);
      if (!model) {
        throw new Error(
          'Firebase is not configured yet. Add VITE_FIREBASE_* values in .env.local or GitHub Actions variables.',
        );
      }
      const res = await model.generateContent([
        'Describe the object in this image in 1-2 short sentences and check if any ID card, passport, or bank card is visible.',
        {
          type: 'inlineData',
          inlineData: {
            mimeType: testImage.mimeType,
            data: testImage.base64,
          },
        },
      ]);
      setImageResult({
        text: res.response.text(),
        inferenceSource: res.response.inferenceSource,
        latencyMs: Math.round(performance.now() - started),
        modeUsed: imageMode,
      });
    } catch (err) {
      setImageError(
        err instanceof Error ? err.message : 'Image inference failed.',
      );
    } finally {
      setImageLoading(false);
    }
  };

  return (
    <div className="stack">
      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div className="row">
            <Activity size={22} aria-hidden="true" />
            <h1 style={{ margin: 0, fontSize: '1.45rem' }}>
              Hybrid AI Diagnostics
            </h1>
          </div>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void refreshAvailability()}
            disabled={checking}
          >
            <RefreshCw size={16} aria-hidden="true" />
            {checking ? 'Checking...' : 'Re-check Availability'}
          </button>
        </div>

        <p className="muted" style={{ margin: 0 }}>
          Verify Chrome on-device Gemini Nano availability, trigger{' '}
          <code className="mono">initializeDeviceModel()</code>, and test text and
          image inference via Firebase AI Logic (<code className="mono">firebase/ai</code>).
        </p>

        <div className="grid-2">
          <div className="alert alert-info stack" style={{ gap: '0.4rem' }}>
            <strong>Environment Status</strong>
            <div>
              Firebase web config:{' '}
              <span className={isFirebaseConfigured ? 'badge badge-device' : 'badge badge-warn'}>
                {isFirebaseConfigured ? 'Configured' : 'Missing (.env.local / CI vars)'}
              </span>
            </div>
            <div>
              App Check (reCAPTCHA Enterprise):{' '}
              <span className={isAppCheckConfigured ? 'badge badge-device' : 'badge badge-warn'}>
                {isAppCheckConfigured ? 'Configured' : 'Not configured'}
              </span>
            </div>
          </div>

          <div className="alert alert-info stack" style={{ gap: '0.4rem' }}>
            <strong>On-Device Gemini Nano Availability</strong>
            <div>
              Text session (<code className="mono">en</code>):{' '}
              <span
                className={
                  textAvailability === 'available'
                    ? 'badge badge-device'
                    : 'badge badge-warn'
                }
              >
                {textAvailability}
              </span>
            </div>
            <div>
              Multimodal session (<code className="mono">en + image</code>):{' '}
              <span
                className={
                  imageAvailability === 'available'
                    ? 'badge badge-device'
                    : 'badge badge-warn'
                }
              >
                {imageAvailability}
              </span>
            </div>
          </div>
        </div>

        <div className="row">
          <button
            type="button"
            className="btn"
            onClick={() => void handleInitializeDeviceModel()}
            disabled={initializing || !isFirebaseConfigured}
          >
            <Download size={16} aria-hidden="true" />
            {initializing
              ? 'Initializing On-Device Model...'
              : 'Initialize On-Device Model (User Click)'}
          </button>
          {!isFirebaseConfigured && (
            <span className="muted">
              Add your Firebase config to enable <code className="mono">firebase/ai</code> calls.
            </span>
          )}
        </div>

        {downloadProgress !== null && (
          <div className="stack" style={{ gap: '0.35rem' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">On-device model download / init</span>
              <strong>{downloadProgress}%</strong>
            </div>
            <div className="progress-track" role="progressbar" aria-valuenow={downloadProgress} aria-valuemin={0} aria-valuemax={100}>
              <div className="progress-fill" style={{ width: `${downloadProgress}%` }} />
            </div>
          </div>
        )}

        {initMessage && (
          <div className="alert alert-success row">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>{initMessage}</span>
          </div>
        )}

        {initError && (
          <div className="alert alert-danger row">
            <AlertTriangle size={18} aria-hidden="true" />
            <span>{initError}</span>
          </div>
        )}

        {(textAvailability === 'unsupported' ||
          textAvailability === 'unavailable' ||
          imageAvailability === 'unavailable') && (
          <div className="alert alert-warn stack" style={{ gap: '0.35rem' }}>
            <strong>Chrome On-Device Setup Tip (Windows Desktop Chrome 139+)</strong>
            <span>
              If status is <code className="mono">unavailable</code> or{' '}
              <code className="mono">unsupported</code>, check{' '}
              <code className="mono">chrome://flags/#optimization-guide-on-device-model</code>{' '}
              (Enabled BypassPerfRequirement),{' '}
              <code className="mono">chrome://flags/#prompt-api-for-gemini-nano</code>, and{' '}
              <code className="mono">chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</code>,
              then check <code className="mono">chrome://on-device-internals</code>.
            </span>
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card stack">
          <div className="row">
            <Cpu size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>1. Text Inference Test</h2>
          </div>

          <div className="field">
            <label htmlFor="diag-text-mode">Inference Mode</label>
            <select
              id="diag-text-mode"
              className="select"
              value={textMode}
              onChange={(e) => setTextMode(e.target.value as InferenceMode)}
            >
              <option value={InferenceMode.ONLY_ON_DEVICE}>
                ONLY_ON_DEVICE (strict local, no cloud fallback)
              </option>
              <option value={InferenceMode.PREFER_ON_DEVICE}>
                PREFER_ON_DEVICE (local first, cloud fallback)
              </option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="diag-text-prompt">Test Prompt</label>
            <textarea
              id="diag-text-prompt"
              className="textarea"
              rows={3}
              value={textPrompt}
              onChange={(e) => setTextPrompt(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn"
            onClick={() => void handleRunTextTest()}
            disabled={textLoading || !isFirebaseConfigured}
          >
            {textLoading ? 'Running Text Test...' : 'Run Text Test'}
          </button>

          {textError && (
            <div className="alert alert-danger">{textError}</div>
          )}

          {textResult && (
            <div className="alert alert-info stack" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <InferenceBadge source={textResult.inferenceSource} />
                <span className="muted">{textResult.latencyMs} ms</span>
              </div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                {textResult.text}
              </pre>
            </div>
          )}
        </section>

        <section className="card stack">
          <div className="row">
            <ImageIcon size={20} aria-hidden="true" />
            <h2 style={{ margin: 0, fontSize: '1.15rem' }}>2. Image Inference Test</h2>
          </div>

          <div className="field">
            <label htmlFor="diag-image-mode">Inference Mode</label>
            <select
              id="diag-image-mode"
              className="select"
              value={imageMode}
              onChange={(e) => setImageMode(e.target.value as InferenceMode)}
            >
              <option value={InferenceMode.ONLY_ON_DEVICE}>
                ONLY_ON_DEVICE (strict local, no cloud fallback)
              </option>
              <option value={InferenceMode.PREFER_ON_DEVICE}>
                PREFER_ON_DEVICE (local first, cloud fallback)
              </option>
            </select>
          </div>

          <div className="row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleGenerateSampleImage}
            >
              Generate Safe Sample Image
            </button>
            <label className="btn btn-secondary" htmlFor="diag-image-file">
              Choose Image
            </label>
            <input
              id="diag-image-file"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={(e) => void handleImageFileChange(e)}
              style={{ display: 'none' }}
            />
          </div>

          {testImage && (
            <img
              src={testImage.dataUrl}
              alt="Diagnostic test preview"
              style={{
                maxWidth: '100%',
                maxHeight: '180px',
                objectFit: 'contain',
                borderRadius: '8px',
                border: '1px solid var(--border)',
              }}
            />
          )}

          <button
            type="button"
            className="btn"
            onClick={() => void handleRunImageTest()}
            disabled={imageLoading || !isFirebaseConfigured || !testImage}
          >
            {imageLoading ? 'Running Image Test...' : 'Run Image Test'}
          </button>

          {imageError && (
            <div className="alert alert-danger">{imageError}</div>
          )}

          {imageResult && (
            <div className="alert alert-info stack" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <InferenceBadge source={imageResult.inferenceSource} />
                <span className="muted">{imageResult.latencyMs} ms</span>
              </div>
              <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
                {imageResult.text}
              </pre>
            </div>
          )}
        </section>
      </div>

      <section className="card stack">
        <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
          3. Direct Browser LanguageModel Probe (Works Even Before Firebase Setup)
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          Tests Chrome&apos;s built-in <code className="mono">LanguageModel</code> directly on user
          click to confirm local Gemini Nano text and image inference before connecting a Firebase project.
        </p>
        <div className="row">
          <button
            type="button"
            className="btn btn-secondary"
            disabled={directLoading}
            onClick={() => void handleRunDirectBrowserTest(false)}
          >
            {directLoading ? 'Running...' : 'Test Direct Text (On-Device)'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={directLoading}
            onClick={() => void handleRunDirectBrowserTest(true)}
          >
            {directLoading ? 'Running...' : 'Test Direct Image (On-Device)'}
          </button>
        </div>
        {directError && <div className="alert alert-danger">{directError}</div>}
        {directOutput && (
          <div className="alert alert-success stack" style={{ gap: '0.4rem' }}>
            <span className="badge badge-device" style={{ alignSelf: 'flex-start' }}>
              Processed directly on your device (Chrome LanguageModel)
            </span>
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}>
              {directOutput}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

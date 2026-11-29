import { useEffect, useState, type ChangeEvent } from 'react';
import { InferenceMode, InferenceSource } from 'firebase/ai';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Download,
  Image as ImageIcon,
  RefreshCw,
  Terminal,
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

const CHROME_FLAGS = [
  {
    label: 'On-device model bypass',
    url: 'chrome://flags/#optimization-guide-on-device-model',
    value: 'Enabled BypassPerfRequirement',
  },
  {
    label: 'Prompt API for Gemini Nano',
    url: 'chrome://flags/#prompt-api-for-gemini-nano',
    value: 'Enabled',
  },
  {
    label: 'Multimodal image input',
    url: 'chrome://flags/#prompt-api-for-gemini-nano-multimodal-input',
    value: 'Enabled',
  },
  {
    label: 'On-device internals status',
    url: 'chrome://on-device-internals',
    value: 'Check model download',
  },
];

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
  const [copiedFlag, setCopiedFlag] = useState<string | null>(null);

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

  const [directLoading, setDirectLoading] = useState(false);
  const [directOutput, setDirectOutput] = useState<string | null>(null);
  const [directError, setDirectError] = useState<string | null>(null);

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

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedFlag(text);
      setTimeout(() => setCopiedFlag(null), 2000);
    } catch {
      // Clipboard API may be blocked in non-HTTPS contexts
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
          'Firebase is not configured yet (.env.local missing VITE_FIREBASE_* values).',
        );
      }
      await model.initializeDeviceModel((progress) => {
        setDownloadProgress(Math.round(progress * 100));
      });
      setDownloadProgress(100);
      setInitMessage('On-device Gemini Nano model initialized and ready.');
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
        throw new Error('Firebase web config is missing.');
      }
      const res = await model.generateContent(textPrompt);
      setTextResult({
        text: res.response.text(),
        inferenceSource: res.response.inferenceSource,
        latencyMs: Math.round(performance.now() - started),
        modeUsed: textMode,
      });
    } catch (err) {
      setTextError(err instanceof Error ? err.message : 'Text inference failed.');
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
        throw new Error('Firebase web config is missing.');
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
      setImageError(err instanceof Error ? err.message : 'Image inference failed.');
    } finally {
      setImageLoading(false);
    }
  };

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

  return (
    <div className="stack" style={{ gap: '20px' }}>
      <div className="alert alert-info">
        <strong>Developer tools:</strong> This page is for judges and developers
        only to inspect browser on-device AI readiness and Firebase setup.
      </div>

      <header className="page-header">
        <div className="row">
          <span className="icon-medallion">
            <Activity size={22} aria-hidden="true" />
          </span>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.5rem' }}>
              Hybrid AI Diagnostics Workbench
            </h1>
            <p className="muted" style={{ margin: 0 }}>
              Verify Chrome Gemini Nano readiness, call{' '}
              <code className="mono">initializeDeviceModel()</code>, and inspect live{' '}
              <code className="mono">inferenceSource</code> provenance.
            </p>
          </div>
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
      </header>

      <div className="grid-2">
        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>Firebase &amp; App Check Telemetry</strong>
            <span
              className={`status-dot ${
                isFirebaseConfigured ? 'status-dot-ok' : 'status-dot-warn'
              }`}
            />
          </div>
          <div className="surface-panel stack" style={{ gap: '10px' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">Firebase Web SDK Config</span>
              <span
                className={
                  isFirebaseConfigured ? 'badge badge-device' : 'badge badge-warn'
                }
              >
                {isFirebaseConfigured ? 'Configured' : 'Missing'}
              </span>
            </div>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">App Check (reCAPTCHA Enterprise)</span>
              <span
                className={
                  isAppCheckConfigured ? 'badge badge-device' : 'badge badge-warn'
                }
              >
                {isAppCheckConfigured ? 'Configured' : 'Awaiting Site Key'}
              </span>
            </div>
          </div>
        </section>

        <section className="card stack">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong>On-Device Gemini Nano Sessions</strong>
            <span
              className={`status-dot ${
                textAvailability === 'available'
                  ? 'status-dot-ok'
                  : 'status-dot-warn'
              }`}
            />
          </div>
          <div className="surface-panel stack" style={{ gap: '10px' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">
                Text session (<code className="mono">en</code>)
              </span>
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
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">
                Multimodal session (<code className="mono">en + image</code>)
              </span>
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
        </section>
      </div>

      <section className="card stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
              Initialize On-Device Model
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Browser user-activation policy requires a click before downloading or
              preparing local Gemini Nano weights.
            </p>
          </div>
          <button
            type="button"
            className="btn"
            onClick={() => void handleInitializeDeviceModel()}
            disabled={initializing || !isFirebaseConfigured}
          >
            <Download size={16} aria-hidden="true" />
            {initializing
              ? 'Initializing...'
              : 'Initialize On-Device Model'}
          </button>
        </div>

        {downloadProgress !== null && (
          <div className="stack" style={{ gap: '6px' }}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="muted">Download / Initialization Progress</span>
              <strong>{downloadProgress}%</strong>
            </div>
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={downloadProgress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                className="progress-fill"
                style={{ width: `${downloadProgress}%` }}
              />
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
          <div className="surface-panel stack" style={{ gap: '10px' }}>
            <strong style={{ fontSize: '0.94rem' }}>
              Chrome Desktop 139+ Setup Flags (Click Copy &amp; Paste in Address Bar)
            </strong>
            {CHROME_FLAGS.map((flag) => (
              <div key={flag.url} className="flag-row">
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                    {flag.label}{' '}
                    <span className="badge badge-muted">{flag.value}</span>
                  </div>
                  <code className="mono muted">{flag.url}</code>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => void handleCopy(flag.url)}
                >
                  {copiedFlag === flag.url ? (
                    <>
                      <Check size={14} aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy size={14} aria-hidden="true" />
                      Copy URL
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="grid-2">
        <section className="card stack">
          <div className="row">
            <span className="icon-medallion">
              <Cpu size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                1. Text Inference Test
              </h2>
              <span className="muted" style={{ fontSize: '0.84rem' }}>
                Via Firebase AI Logic (<code className="mono">firebase/ai</code>)
              </span>
            </div>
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

          {textError && <div className="alert alert-danger">{textError}</div>}

          {textResult && (
            <div className="alert alert-info stack" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <InferenceBadge source={textResult.inferenceSource} />
                <span className="badge badge-muted">{textResult.latencyMs} ms</span>
              </div>
              <pre
                style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}
              >
                {textResult.text}
              </pre>
            </div>
          )}
        </section>

        <section className="card stack">
          <div className="row">
            <span className="icon-medallion">
              <ImageIcon size={19} aria-hidden="true" />
            </span>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.12rem' }}>
                2. Image Inference Test
              </h2>
              <span className="muted" style={{ fontSize: '0.84rem' }}>
                Multimodal JPEG test (<code className="mono">firebase/ai</code>)
              </span>
            </div>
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
                maxHeight: '160px',
                objectFit: 'contain',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                background: 'var(--surface-muted)',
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

          {imageError && <div className="alert alert-danger">{imageError}</div>}

          {imageResult && (
            <div className="alert alert-info stack" style={{ gap: '0.5rem' }}>
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <InferenceBadge source={imageResult.inferenceSource} />
                <span className="badge badge-muted">{imageResult.latencyMs} ms</span>
              </div>
              <pre
                style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}
              >
                {imageResult.text}
              </pre>
            </div>
          )}
        </section>
      </div>

      <section className="card stack">
        <div className="row">
          <span className="icon-medallion">
            <Terminal size={19} aria-hidden="true" />
          </span>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
              3. Direct Chrome LanguageModel Probe
            </h2>
            <p className="muted" style={{ margin: 0 }}>
              Tests Chrome&apos;s built-in <code className="mono">LanguageModel</code>{' '}
              directly without any cloud network call.
            </p>
          </div>
        </div>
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
            <pre
              style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit' }}
            >
              {directOutput}
            </pre>
          </div>
        )}
      </section>
    </div>
  );
}

import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  EyeOff,
  RotateCcw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  exportFlattenedJpeg,
  loadFileToCanvasDimensions,
  renderBlurredCanvas,
  type BlurRect,
  type FlattenedImage,
} from '../lib/imagePipeline';
import {
  checkPhotoSensitiveDataOnDevice,
  formatAIError,
  type SensitiveCheckResult,
} from '../lib/aiTasks';
import { isFirebaseConfigured } from '../lib/firebase';
import { InferenceBadge } from './InferenceBadge';

interface PhotoBlurEditorProps {
  onPhotoApproved: (image: FlattenedImage | null) => void;
}

export function PhotoBlurEditor({ onPhotoApproved }: PhotoBlurEditorProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [bitmap, setBitmap] = useState<ImageBitmap | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [blurRects, setBlurRects] = useState<BlurRect[]>([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [previewRect, setPreviewRect] = useState<BlurRect | null>(null);

  const [checkingSensitive, setCheckingSensitive] = useState(false);
  const [sensitiveResult, setSensitiveResult] =
    useState<SensitiveCheckResult | null>(null);
  const [sensitiveError, setSensitiveError] = useState<string | null>(null);

  const [manualReviewed, setManualReviewed] = useState(false);
  const [approvedImage, setApprovedImage] = useState<FlattenedImage | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    if (!bitmap || !dims || !canvasRef.current) return;
    const rects = previewRect ? [...blurRects, previewRect] : blurRects;
    renderBlurredCanvas(canvasRef.current, bitmap, rects);
  }, [bitmap, dims, blurRects, previewRect]);

  useEffect(() => {
    return () => {
      bitmap?.close();
    };
  }, [bitmap]);

  const resetApproval = () => {
    setApprovedImage(null);
    onPhotoApproved(null);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setExportError(null);
    setSensitiveError(null);
    setSensitiveResult(null);
    setManualReviewed(false);
    setBlurRects([]);
    resetApproval();

    try {
      const loaded = await loadFileToCanvasDimensions(file);
      setBitmap((prev) => {
        prev?.close();
        return loaded.bitmap;
      });
      setDims({ width: loaded.width, height: loaded.height });
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to load photo.',
      );
    }
  };

  const runOnDevicePrivacyCheck = async () => {
    if (!canvasRef.current || !bitmap) return;
    setCheckingSensitive(true);
    setSensitiveError(null);
    setSensitiveResult(null);
    try {
      if (!isFirebaseConfigured) {
        throw new Error(
          'Firebase config is missing, so firebase/ai ONLY_ON_DEVICE cannot run yet.',
        );
      }
      // Check current in-memory canvas JPEG locally on device ONLY
      const temp = exportFlattenedJpeg(canvasRef.current);
      const res = await checkPhotoSensitiveDataOnDevice(
        temp.base64,
        temp.mimeType,
      );
      setSensitiveResult(res);
      if (res.isIdOrBankCard) {
        setManualReviewed(false);
        resetApproval();
      }
    } catch (err) {
      setSensitiveError(formatAIError(err));
    } finally {
      setCheckingSensitive(false);
    }
  };

  const getCanvasPoint = (e: PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / Math.max(1, rect.width);
    const scaleY = canvas.height / Math.max(1, rect.height);
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    setDragStart(pt);
    setPreviewRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
  };

  const handlePointerMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragStart) return;
    const pt = getCanvasPoint(e);
    setPreviewRect({
      x: Math.min(dragStart.x, pt.x),
      y: Math.min(dragStart.y, pt.y),
      w: Math.abs(pt.x - dragStart.x),
      h: Math.abs(pt.y - dragStart.y),
    });
  };

  const handlePointerUp = () => {
    if (previewRect && previewRect.w >= 6 && previewRect.h >= 6) {
      setBlurRects((prev) => [...prev, previewRect]);
      resetApproval();
    }
    setDragStart(null);
    setPreviewRect(null);
  };

  const handleConfirmExport = () => {
    setExportError(null);
    if (!canvasRef.current) return;
    if (sensitiveResult?.isIdOrBankCard) {
      setExportError(
        'Publishing photos of ID documents or bank cards is not allowed.',
      );
      return;
    }
    if (!manualReviewed) {
      setExportError(
        'Please review the photo and check the manual confirmation box first.',
      );
      return;
    }
    try {
      const flattened = exportFlattenedJpeg(canvasRef.current);
      setApprovedImage(flattened);
      onPhotoApproved(flattened);
    } catch (err) {
      setExportError(
        err instanceof Error ? err.message : 'Failed to export blurred image.',
      );
    }
  };

  const handleRemovePhoto = () => {
    setBitmap((prev) => {
      prev?.close();
      return null;
    });
    setDims(null);
    setBlurRects([]);
    setSensitiveResult(null);
    setSensitiveError(null);
    setManualReviewed(false);
    resetApproval();
  };

  return (
    <section className="card stack" style={{ background: 'var(--bg)' }}>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <EyeOff size={18} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.1rem' }}>
            Optional Photo (In-Memory Privacy Pipeline)
          </h2>
        </div>
        {bitmap && (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleRemovePhoto}
          >
            Remove Photo
          </button>
        )}
      </div>

      <p className="muted" style={{ margin: 0 }}>
        Your original photo stays in browser memory only. Run the{' '}
        <code className="mono">ONLY_ON_DEVICE</code> privacy check, drag on the
        photo to blur faces/labels/cards, confirm manually, and export a new
        EXIF-stripped JPEG thumbnail.
      </p>

      <div>
        <label htmlFor="photo-upload-input" className="btn btn-secondary">
          <Upload size={16} aria-hidden="true" />
          {bitmap ? 'Choose Another Photo' : 'Select Photo (Stays in Memory)'}
        </label>
        <input
          id="photo-upload-input"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => void handleFileChange(e)}
          style={{ display: 'none' }}
        />
      </div>

      {bitmap && dims && (
        <div className="stack">
          <div className="row">
            <button
              type="button"
              className="btn"
              disabled={checkingSensitive}
              onClick={() => void runOnDevicePrivacyCheck()}
            >
              <ShieldAlert size={16} aria-hidden="true" />
              {checkingSensitive
                ? 'Checking Locally...'
                : '1. Check Sensitive Data (On-Device Only)'}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => {
                setBlurRects((prev) => [
                  ...prev,
                  {
                    x: Math.round(dims.width * 0.25),
                    y: Math.round(dims.height * 0.25),
                    w: Math.round(dims.width * 0.5),
                    h: Math.round(dims.height * 0.3),
                  },
                ]);
                resetApproval();
              }}
            >
              Blur Center Box
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={blurRects.length === 0}
              onClick={() => {
                setBlurRects((prev) => prev.slice(0, -1));
                resetApproval();
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Undo Blur
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={blurRects.length === 0}
              onClick={() => {
                setBlurRects([]);
                resetApproval();
              }}
            >
              <Eraser size={15} aria-hidden="true" />
              Clear Blurs
            </button>
          </div>

          {sensitiveResult && (
            <div
              className={
                sensitiveResult.isIdOrBankCard
                  ? 'alert alert-danger stack'
                  : sensitiveResult.hasSensitiveData
                    ? 'alert alert-warn stack'
                    : 'alert alert-success stack'
              }
              style={{ gap: '0.4rem' }}
            >
              <div className="row" style={{ justifyContent: 'space-between' }}>
                <strong>
                  {sensitiveResult.isIdOrBankCard
                    ? 'Blocked: ID document or bank card detected'
                    : sensitiveResult.hasSensitiveData
                      ? 'Sensitive details detected — blur them below'
                      : 'No obvious sensitive data flagged — manual review still required'}
                </strong>
                <InferenceBadge source={sensitiveResult.inferenceSource} />
              </div>
              {sensitiveResult.detectedItems.length > 0 && (
                <span>Detected: {sensitiveResult.detectedItems.join(', ')}</span>
              )}
              <span>{sensitiveResult.advice}</span>
            </div>
          )}

          {sensitiveError && (
            <div className="alert alert-warn row">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                {sensitiveError} (Not sent to cloud AI — please inspect and blur
                any sensitive regions manually below.)
              </span>
            </div>
          )}

          <div>
            <canvas
              ref={canvasRef}
              width={dims.width}
              height={dims.height}
              aria-label="Manual blur canvas: drag to blur private areas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{
                maxWidth: '100%',
                height: 'auto',
                borderRadius: '10px',
                border: '1px solid var(--border)',
                cursor: 'crosshair',
                touchAction: 'none',
              }}
            />
          </div>

          <label className="row" style={{ cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={manualReviewed}
              disabled={Boolean(sensitiveResult?.isIdOrBankCard)}
              onChange={(e) => {
                setManualReviewed(e.target.checked);
                if (!e.target.checked) resetApproval();
              }}
            />
            <span>
              I manually reviewed this image, blurred any private info, and
              confirm it is not an ID document or bank card.
            </span>
          </label>

          {exportError && <div className="alert alert-danger">{exportError}</div>}

          <div className="row">
            <button
              type="button"
              className="btn"
              disabled={!manualReviewed || Boolean(sensitiveResult?.isIdOrBankCard)}
              onClick={handleConfirmExport}
            >
              2. Confirm &amp; Flatten Blurred Photo
            </button>
            {approvedImage && (
              <span className="badge badge-device">
                <CheckCircle2 size={14} aria-hidden="true" />
                Ready ({Math.round(approvedImage.byteSize / 1024)} KB EXIF-free JPEG)
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

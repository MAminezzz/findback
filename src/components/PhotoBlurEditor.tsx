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
import { toFriendlyError } from '../lib/errors';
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
        toFriendlyError(err, 'Please choose a valid PNG, JPEG, or WebP photo.'),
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
        throw new Error('unavailable');
      }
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
        'Photos of ID cards or bank cards cannot be posted on FindBack.',
      );
      return;
    }
    if (!manualReviewed) {
      setExportError(
        'Please review the photo and check the confirmation box first.',
      );
      return;
    }
    try {
      const flattened = exportFlattenedJpeg(canvasRef.current);
      setApprovedImage(flattened);
      onPhotoApproved(flattened);
    } catch (err) {
      setExportError(
        toFriendlyError(
          err,
          'This photo is too large to save. Please try another photo.',
        ),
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
    <section className="surface-panel stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div className="row">
          <EyeOff size={18} aria-hidden="true" />
          <h2 style={{ margin: 0, fontSize: '1.06rem' }}>
            Optional Photo &amp; Privacy Blur
          </h2>
        </div>
        {bitmap && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleRemovePhoto}
          >
            Remove photo
          </button>
        )}
      </div>

      <p className="muted" style={{ margin: 0 }}>
        Your original photo stays on your device. Check it for private details,
        drag over any sensitive areas to blur them, and confirm before saving.
      </p>

      <div>
        <label htmlFor="photo-upload-input" className="btn btn-secondary">
          <Upload size={16} aria-hidden="true" />
          {bitmap ? 'Choose another photo' : 'Select a photo'}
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
              {checkingSensitive ? 'Checking photo...' : '1. Check photo privacy'}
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
              Blur center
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
              Undo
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
              Clear blurs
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
                    ? 'Cannot publish: ID document or bank card detected'
                    : sensitiveResult.hasSensitiveData
                      ? 'Private details spotted — please blur them below'
                      : 'No obvious private details spotted — please still double-check'}
                </strong>
                <InferenceBadge source={sensitiveResult.inferenceSource} />
              </div>
              {sensitiveResult.detectedItems.length > 0 && (
                <span>Found: {sensitiveResult.detectedItems.join(', ')}</span>
              )}
              <span>{sensitiveResult.advice}</span>
            </div>
          )}

          {sensitiveError && (
            <div className="alert alert-warn row">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                Automatic privacy check isn&apos;t available on this device. Please
                review the photo and blur any faces, cards, or numbers manually.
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
              I reviewed this photo, blurred any private details, and confirm it
              is not an ID document or bank card.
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
              2. Save blurred photo for post
            </button>
            {approvedImage && (
              <span className="badge badge-device">
                <CheckCircle2 size={14} aria-hidden="true" />
                Photo ready to share
              </span>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

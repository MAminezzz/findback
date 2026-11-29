import { InferenceSource } from 'firebase/ai';
import { Cloud, Cpu } from 'lucide-react';
import { formatInferenceSourceLabel } from '../lib/ai';

interface InferenceBadgeProps {
  source: InferenceSource | undefined;
}

export function InferenceBadge({ source }: InferenceBadgeProps) {
  if (source === InferenceSource.ON_DEVICE) {
    return (
      <span
        className="badge badge-device"
        title="Analyzed locally on your device"
      >
        <Cpu size={14} aria-hidden="true" />
        {formatInferenceSourceLabel(source)}
      </span>
    );
  }

  if (source === InferenceSource.IN_CLOUD) {
    return (
      <span
        className="badge badge-cloud"
        title="Processed using cloud AI"
      >
        <Cloud size={14} aria-hidden="true" />
        {formatInferenceSourceLabel(source)}
      </span>
    );
  }

  return null;
}

import { InferenceSource } from 'firebase/ai';
import { Cloud, Cpu, HelpCircle } from 'lucide-react';
import { formatInferenceSourceLabel } from '../lib/ai';

interface InferenceBadgeProps {
  source: InferenceSource | undefined;
}

export function InferenceBadge({ source }: InferenceBadgeProps) {
  const label = formatInferenceSourceLabel(source);

  if (source === InferenceSource.ON_DEVICE) {
    return (
      <span className="badge badge-device" title="Executed locally by Chrome Gemini Nano">
        <Cpu size={14} aria-hidden="true" />
        {label}
      </span>
    );
  }

  if (source === InferenceSource.IN_CLOUD) {
    return (
      <span className="badge badge-cloud" title="Executed via Firebase AI Logic cloud Gemini">
        <Cloud size={14} aria-hidden="true" />
        {label}
      </span>
    );
  }

  return (
    <span className="badge badge-muted">
      <HelpCircle size={14} aria-hidden="true" />
      {label}
    </span>
  );
}

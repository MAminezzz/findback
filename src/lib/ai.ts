import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  type GenerativeModel,
} from 'firebase/ai';
import { app } from './firebase';

export type OnDeviceAvailability =
  | 'available'
  | 'downloadable'
  | 'downloading'
  | 'unavailable'
  | 'unsupported';

interface BrowserLanguageModelAPI {
  availability?: (options?: {
    expectedInputs?: Array<{ type: 'text' | 'image' | 'audio'; languages?: string[] }>;
    expectedOutputs?: Array<{ type: 'text' | 'image' | 'audio'; languages?: string[] }>;
  }) => Promise<string>;
}

export function formatInferenceSourceLabel(
  source: InferenceSource | undefined,
): string {
  if (source === InferenceSource.ON_DEVICE) {
    return 'Processed on your device';
  }
  if (source === InferenceSource.IN_CLOUD) {
    return 'Processed in the cloud';
  }
  return 'Inference source unavailable';
}

export function getBrowserLanguageModelAPI(): BrowserLanguageModelAPI | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const maybeGlobal = globalThis as unknown as {
    LanguageModel?: BrowserLanguageModelAPI;
  };
  return maybeGlobal.LanguageModel ?? null;
}

export async function checkOnDeviceAvailability(
  includeImage: boolean,
): Promise<OnDeviceAvailability> {
  const api = getBrowserLanguageModelAPI();
  if (!api || typeof api.availability !== 'function') {
    return 'unsupported';
  }
  try {
    const expectedInputs: Array<{ type: 'text' | 'image'; languages?: string[] }> =
      includeImage
        ? [
            { type: 'text', languages: ['en'] },
            { type: 'image' },
          ]
        : [{ type: 'text', languages: ['en'] }];

    const status = await api.availability({
      expectedInputs,
      expectedOutputs: [{ type: 'text', languages: ['en'] }],
    });

    if (
      status === 'available' ||
      status === 'downloadable' ||
      status === 'downloading' ||
      status === 'unavailable'
    ) {
      return status;
    }
    return 'unavailable';
  } catch {
    return 'unavailable';
  }
}

export function getAIService() {
  if (!app) {
    return null;
  }
  return getAI(app, { backend: new GoogleAIBackend() });
}

export function createTextHybridModel(
  mode: InferenceMode,
  cloudModel = 'gemini-3.5-flash-lite',
): GenerativeModel | null {
  const ai = getAIService();
  if (!ai) {
    return null;
  }
  return getGenerativeModel(ai, {
    mode,
    onDeviceParams: {
      createOptions: {
        expectedInputs: [{ type: 'text', languages: ['en'] }],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      },
    },
    inCloudParams: {
      model: cloudModel,
    },
  });
}

export function createMultimodalHybridModel(
  mode: InferenceMode,
  cloudModel = 'gemini-3.5-flash-lite',
): GenerativeModel | null {
  const ai = getAIService();
  if (!ai) {
    return null;
  }
  return getGenerativeModel(ai, {
    mode,
    onDeviceParams: {
      createOptions: {
        expectedInputs: [
          { type: 'text', languages: ['en'] },
          { type: 'image' },
        ],
        expectedOutputs: [{ type: 'text', languages: ['en'] }],
      },
    },
    inCloudParams: {
      model: cloudModel,
    },
  });
}

export async function runOnDeviceBrowserDirectTest(
  prompt: string,
  imageBase64?: { mimeType: 'image/jpeg'; data: string },
): Promise<string> {
  const maybeGlobal = globalThis as unknown as {
    LanguageModel?: {
      create: (opts?: unknown) => Promise<{
        prompt: (input: unknown) => Promise<string>;
        destroy: () => void;
      }>;
    };
  };
  if (!maybeGlobal.LanguageModel) {
    throw new Error('Browser LanguageModel API is not exposed in this browser.');
  }
  const expectedInputs = imageBase64
    ? [{ type: 'text', languages: ['en'] }, { type: 'image' }]
    : [{ type: 'text', languages: ['en'] }];
  const session = await maybeGlobal.LanguageModel.create({
    expectedInputs,
    expectedOutputs: [{ type: 'text', languages: ['en'] }],
  });
  try {
    const content: Array<{ type: 'text' | 'image'; value: unknown }> = [
      { type: 'text', value: prompt },
    ];
    if (imageBase64) {
      const resp = await fetch(
        `data:${imageBase64.mimeType};base64,${imageBase64.data}`,
      );
      const blob = await resp.blob();
      const bitmap = await createImageBitmap(blob);
      content.push({ type: 'image', value: bitmap });
    }
    return await session.prompt([{ role: 'user', content }]);
  } finally {
    session.destroy();
  }
}

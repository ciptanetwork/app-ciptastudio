import {
  GoogleGenAI,
  GenerateContentParameters,
  GenerateContentResponse,
} from '@google/genai';

const MODEL_FALLBACK_CHAIN = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'] as const;

export interface ParsedGeminiError {
  status: number;
  codeText: string;
  rawMessage: string;
  isRetryable: boolean;
  isAuthError: boolean;
  isQuotaError: boolean;
  isHighDemand: boolean;
  userMessage: string;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createGeminiClient(apiKey: string): GoogleGenAI {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export function classifyGeminiError(error: unknown): ParsedGeminiError {
  const errObj = error as { status?: number; code?: number; message?: string } | null;
  let status =
    typeof errObj?.status === 'number'
      ? errObj.status
      : typeof errObj?.code === 'number'
      ? errObj.code
      : 500;
  let codeText = '';
  let rawMessage =
    error instanceof Error
      ? error.message
      : typeof errObj?.message === 'string'
      ? errObj.message
      : 'Terjadi kesalahan saat menghubungi layanan Gemini AI.';

  // Unwrap nested JSON error payloads often included in SDK error.message
  const trimmed = rawMessage.trim();
  const jsonStart = trimmed.indexOf('{');
  const jsonEnd = trimmed.lastIndexOf('}');
  if (jsonStart !== -1 && jsonEnd > jsonStart) {
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart, jsonEnd + 1)) as {
        error?: { code?: number; message?: string; status?: string };
      };
      if (parsed?.error) {
        if (typeof parsed.error.code === 'number') status = parsed.error.code;
        if (typeof parsed.error.status === 'string') codeText = parsed.error.status;
        if (typeof parsed.error.message === 'string') rawMessage = parsed.error.message;
      }
    } catch {
      // Keep original message
    }
  }

  const lower = `${codeText} ${rawMessage}`.toLowerCase();

  const isAuthError =
    status === 401 ||
    status === 403 ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid');

  const isQuotaError =
    status === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota');

  const isHighDemand =
    status === 503 ||
    status === 502 ||
    status === 504 ||
    lower.includes('unavailable') ||
    lower.includes('high demand') ||
    lower.includes('overloaded');

  const isTransient =
    isHighDemand ||
    status === 500 ||
    lower.includes('internal') ||
    lower.includes('timeout') ||
    lower.includes('econnreset') ||
    lower.includes('fetch failed');

  let userMessage = rawMessage;
  if (isAuthError) {
    userMessage =
      'API key Gemini tidak valid atau tidak memiliki izin. Silakan periksa API key pada panel Settings > Secrets.';
  } else if (isQuotaError) {
    userMessage =
      'Kuota API Gemini pada paket saat ini telah tercapai (429 RESOURCE_EXHAUSTED). Silakan tunggu beberapa saat sebelum mencoba lagi, atau tingkatkan ke API key berbayar (billing aktif) melalui panel Settings > Secrets untuk kuota lebih besar.';
  } else if (isHighDemand) {
    userMessage =
      'Server Gemini sedang mengalami lonjakan trafik tinggi (503). Silakan tunggu beberapa detik lalu coba kembali.';
  }

  return {
    status: status >= 400 && status < 600 ? status : 500,
    codeText,
    rawMessage,
    isRetryable: !isAuthError && (isTransient || isQuotaError || status === 404),
    isAuthError,
    isQuotaError,
    isHighDemand,
    userMessage,
  };
}

/**
 * Calls `ai.models.generateContent` with conservative retry/backoff on transient
 * 503/5xx spikes and single-shot fallback across models without wasting quota
 * on repeated 429 retries.
 */
export async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: Omit<GenerateContentParameters, 'model'>,
  options?: {
    models?: readonly string[];
    maxTransientRetriesPrimary?: number;
  }
): Promise<{ response: GenerateContentResponse; modelUsed: string }> {
  const models = options?.models ?? MODEL_FALLBACK_CHAIN;
  const maxTransientRetriesPrimary = options?.maxTransientRetriesPrimary ?? 1;

  let lastError: unknown = null;

  for (let modelIdx = 0; modelIdx < models.length; modelIdx++) {
    const model = models[modelIdx];
    const maxAttempts = modelIdx === 0 ? 1 + maxTransientRetriesPrimary : 1;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const response = await ai.models.generateContent({
          ...params,
          model,
        });
        return { response, modelUsed: model };
      } catch (err: unknown) {
        lastError = err;
        const info = classifyGeminiError(err);

        // Immediately surface auth/client errors that retrying cannot fix
        if (info.isAuthError || !info.isRetryable) {
          throw err;
        }

        // Do NOT retry 429 or 404 on the same model — immediately try fallback model (if any)
        if (info.isQuotaError || info.status === 404) {
          break;
        }

        // Transient 503/5xx error: wait briefly before one retry on primary model
        if (attempt < maxAttempts) {
          const delayMs = 1200 * attempt + Math.floor(Math.random() * 350);
          await sleep(delayMs);
        }
      }
    }
  }

  throw lastError ?? new Error('Gagal memproses permintaan ke Gemini AI.');
}

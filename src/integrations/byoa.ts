import type { ChatCompletionRequest, TelemetryMetrics } from '@orf/core';
import type { InstalledModel } from './orf';

const DEEPSEEK_KEY_STORAGE = 'syno.byoa.deepseekKey';
const DEEPSEEK_ENDPOINT = 'https://api.deepseek.com/chat/completions';

export const BYOA_MODELS: InstalledModel[] = [
  { id: 'deepseek:deepseek-chat', name: 'dpsk · deepseek-chat (BYOA)', isCloud: false },
  { id: 'deepseek:deepseek-reasoner', name: 'dpsk · deepseek-reasoner (BYOA)', isCloud: false },
];

export function isByoaModel(modelId: string): boolean {
  return modelId.startsWith('deepseek:');
}

export function loadByoaKey(): string {
  try {
    return typeof localStorage !== 'undefined' ? (localStorage.getItem(DEEPSEEK_KEY_STORAGE) ?? '') : '';
  } catch {
    return '';
  }
}

export function saveByoaKey(key: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const trimmed = key.trim();
    if (trimmed) localStorage.setItem(DEEPSEEK_KEY_STORAGE, trimmed);
    else localStorage.removeItem(DEEPSEEK_KEY_STORAGE);
  } catch {}
}

export function resolveByoaKey(scoreApiKey?: string): string {
  const fromScore = scoreApiKey?.trim();
  return fromScore || loadByoaKey().trim();
}

export interface ByoaChunk {
  delta?: string;
  reasoningDelta?: string;
  telemetry?: TelemetryMetrics;
  error?: string;
  runId?: string;
  event?: { message: string };
}

export async function streamByoaChat(
  request: ChatCompletionRequest,
  apiKey: string,
  onChunk: (chunk: ByoaChunk) => void
): Promise<TelemetryMetrics> {
  const key = apiKey.trim();
  if (!key) {
    throw new Error('DeepSeek API key required. Set !api=sk-... in score or paste it in Agents.');
  }
  const modelName = request.model.replace(/^deepseek:/, '') || 'deepseek-chat';
  const isReasoner = modelName.includes('reasoner');
  const body: Record<string, unknown> = {
    model: modelName,
    messages: request.messages,
    stream: true,
    stream_options: { include_usage: true },
    ...(isReasoner ? {} : { temperature: request.temperature ?? 0.35 }),
    ...(request.format === 'json' && !isReasoner ? { response_format: { type: 'json_object' } } : {}),
  };

  const response = await fetch(DEEPSEEK_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
    signal: request.signal,
  });

  if (!response.ok) {
    let detail = `DeepSeek API returned ${response.status}`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson?.error?.message) detail = `DeepSeek ${response.status}: ${errJson.error.message}`;
    } catch {}
    throw new Error(detail);
  }

  const startedAt = performance.now();
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let promptTokenBasis: 'provider' | 'estimated' = 'estimated';
  let completionTokenBasis: 'provider' | 'estimated' = 'estimated';
  let fullContent = '';
  let fullReasoning = '';

  const buildTelemetry = (): TelemetryMetrics => ({
    promptTokens: promptTokenBasis === 'provider' ? promptTokens : Math.ceil(request.messages.reduce((s, m) => s + m.content.length, 0) / 4),
    completionTokens: completionTokenBasis === 'provider' ? completionTokens : Math.ceil((fullContent.length + fullReasoning.length) / 4),
    totalTokens: totalTokens || (promptTokens + completionTokens),
    promptTokenBasis,
    completionTokenBasis,
    durationMs: Math.round(performance.now() - startedAt),
  } as TelemetryMetrics);

  const reader = response.body?.getReader();
  if (!reader) throw new Error('DeepSeek response stream unavailable.');

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nl: number;
    while ((nl = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, nl).trim();
      buffer = buffer.slice(nl + 1);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (payload === '[DONE]') continue;
      let parsed: {
        id?: string;
        choices?: { delta?: { content?: string; reasoning_content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number; total_tokens?: number };
        error?: { message?: string };
      };
      try {
        parsed = JSON.parse(payload);
      } catch {
        continue;
      }
      if (parsed.error?.message) throw new Error(parsed.error.message);
      const deltaObj = parsed.choices?.[0]?.delta;
      const delta = deltaObj?.content;
      const reasoningDelta = deltaObj?.reasoning_content;
      if (delta) fullContent += delta;
      if (reasoningDelta) fullReasoning += reasoningDelta;
      if (parsed.usage) {
        if (typeof parsed.usage.prompt_tokens === 'number') {
          promptTokens = parsed.usage.prompt_tokens;
          promptTokenBasis = 'provider';
        }
        if (typeof parsed.usage.completion_tokens === 'number') {
          completionTokens = parsed.usage.completion_tokens;
          completionTokenBasis = 'provider';
        }
        if (typeof parsed.usage.total_tokens === 'number') {
          totalTokens = parsed.usage.total_tokens;
        }
      }
      if (delta || reasoningDelta || parsed.usage) {
        onChunk({
          ...(delta ? { delta } : {}),
          ...(reasoningDelta ? { reasoningDelta } : {}),
          ...(parsed.id ? { runId: parsed.id } : {}),
          telemetry: buildTelemetry(),
        });
      }
    }
  }

  return buildTelemetry();
}

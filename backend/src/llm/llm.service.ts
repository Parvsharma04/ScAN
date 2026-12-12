import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import axios from 'axios';
import { AppConfigService } from '../config/config.service';

export interface CompletionRequest {
  system: string;
  prompt: string;
  /** Ask the model to reply with a JSON object. */
  json?: boolean;
  maxTokens?: number;
  temperature?: number;
  timeoutMs?: number;
}

type Provider = 'groq' | 'gemini';

/**
 * One small wrapper around the text-generation APIs we support.
 * Callers describe *what* they want; this class knows *how* to ask each provider.
 * LLM_PROVIDER picks the preferred one; if it fails we try the other (when it has a key).
 */
@Injectable()
export class LlmService {
  private readonly logger = new Logger('LLM');
  /** Providers with an API key, preferred first. */
  private readonly providers: Provider[];

  constructor(private readonly config: AppConfigService) {
    const keys: Record<Provider, string | undefined> = {
      groq: config.groqApiKey,
      gemini: config.geminiApiKey,
    };
    const preferred: Provider =
      config.llmProvider === 'gemini' ? 'gemini' : 'groq';
    const order: Provider[] =
      preferred === 'groq' ? ['groq', 'gemini'] : ['gemini', 'groq'];
    this.providers = order.filter((p) => keys[p]);
    if (this.providers.length) {
      this.logger.log(`Using ${this.providers.join(', then ')}`);
    } else {
      this.logger.warn('No LLM key set: recipe suggestions are disabled');
    }
  }

  isConfigured(): boolean {
    return this.providers.length > 0;
  }

  async complete(request: CompletionRequest): Promise<string> {
    if (!this.providers.length) {
      throw new ServiceUnavailableException(
        'Recipe suggestions are not set up on the server yet (missing GROQ_API_KEY or GEMINI_API_KEY).',
      );
    }
    let lastError: unknown;
    for (const provider of this.providers) {
      try {
        const text =
          provider === 'groq'
            ? await this.groq(request)
            : await this.gemini(request);
        if (text) return text;
        lastError = new Error(`${provider} returned an empty response`);
      } catch (error) {
        lastError = error;
      }
      this.logger.warn(`${provider} failed: ${describe(lastError)}`);
    }
    throw lastError instanceof Error ? lastError : new Error('LLM failed');
  }

  private async groq(req: CompletionRequest): Promise<string | undefined> {
    const response = await axios.post<{
      choices?: { message?: { content?: string } }[];
    }>(
      'https://api.groq.com/openai/v1/chat/completions',
      {
        model: this.config.groqModel,
        messages: [
          { role: 'system', content: req.system },
          { role: 'user', content: req.prompt },
        ],
        temperature: req.temperature ?? 0.7,
        max_tokens: req.maxTokens ?? 1024,
        ...(req.json ? { response_format: { type: 'json_object' } } : {}),
      },
      {
        headers: { Authorization: `Bearer ${this.config.groqApiKey}` },
        timeout: req.timeoutMs ?? 30_000,
      },
    );
    return response.data.choices?.[0]?.message?.content?.trim();
  }

  private async gemini(req: CompletionRequest): Promise<string | undefined> {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.config.geminiModel}:generateContent`;
    const response = await axios.post<{
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    }>(
      url,
      {
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: 'user', parts: [{ text: req.prompt }] }],
        generationConfig: {
          temperature: req.temperature ?? 0.7,
          maxOutputTokens: req.maxTokens ?? 1024,
          ...(req.json ? { responseMimeType: 'application/json' } : {}),
        },
      },
      {
        headers: { 'x-goog-api-key': this.config.geminiApiKey },
        timeout: req.timeoutMs ?? 30_000,
      },
    );
    return response.data.candidates?.[0]?.content?.parts
      ?.map((p) => p.text ?? '')
      .join('')
      .trim();
  }
}

/** Readable error text, including the provider's own message when there is one. */
function describe(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | { error?: { message?: string } }
      | undefined;
    return data?.error?.message ?? error.message;
  }
  return error instanceof Error ? error.message : String(error);
}

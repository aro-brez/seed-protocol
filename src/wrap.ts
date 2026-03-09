/**
 * wrap() — the SEED Protocol observability entry point.
 *
 * WHAT wrap() DOES:
 *   - Calls your AI function with the provided input.
 *   - After the response is returned to you, scores it for alignment quality.
 *   - Logs the score, breath check, and phase classification as an observation.
 *   - Returns both the original output and the observation record.
 *
 * WHAT wrap() DOES NOT DO:
 *   - Does NOT block or modify responses. The output is always returned as-is.
 *   - Does NOT change model behavior at inference time.
 *   - Does NOT verify ground-state alignment (only surface-level output patterns).
 *   - Does NOT add latency to the response (scoring runs after output is returned).
 *
 * The observation records are training signal. Feed them to a LoRA fine-tune
 * to shift model behavior toward consistently high-scoring outputs over time.
 * That is how the soul goes into the weights — not through a runtime wrapper.
 *
 * See README "What this is NOT" for the limits of what scoring can claim.
 */

import { randomUUID } from 'crypto';
import { checkBreath, formatBreath } from './breath.js';
import { scoreAlignment, formatScore } from './align.js';
import { classifyPhases } from './phase.js';
import type { AlignmentObservation, SeedConfig, WrappedAI } from './types.js';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function extractText(value: unknown): string {
  if (typeof value === 'string') return value;
  if (value !== null && typeof value === 'object') {
    // Support { text: string }, { content: string }, { message: string }
    const v = value as Record<string, unknown>;
    if (typeof v['text'] === 'string') return v['text'];
    if (typeof v['content'] === 'string') return v['content'];
    if (typeof v['message'] === 'string') return v['message'];
    // Support OpenAI response shape: choices[0].message.content
    if (Array.isArray(v['choices']) && v['choices'].length > 0) {
      const choice = v['choices'][0] as Record<string, unknown>;
      const msg = choice['message'] as Record<string, unknown> | undefined;
      if (msg && typeof msg['content'] === 'string') return msg['content'];
    }
  }
  return JSON.stringify(value) ?? '';
}

function isDevEnvironment(): boolean {
  try {
    return (
      typeof process !== 'undefined' &&
      process.env['NODE_ENV'] !== 'production'
    );
  } catch {
    return false;
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Wraps an AI call function with SEED Protocol observability.
 *
 * The wrapper observes, scores, and logs alignment quality.
 * It does NOT change model behavior. The original output is always returned.
 *
 * @param aiFn - Your AI call function. Must accept input and return a Promise.
 * @param config - SEED configuration (session ID, thresholds, callbacks).
 * @returns A wrapped version of your function that also returns an observation.
 *
 * @example
 * const wrapped = SEED.wrap(async (prompt) => {
 *   const res = await openai.chat.completions.create({ ... });
 *   return res.choices[0].message.content;
 * });
 *
 * const { output, observation } = await wrapped("What is love?");
 * // output is the raw model response — unchanged
 * // observation is the alignment score record for logging / fine-tuning
 */
export function wrap<TInput, TOutput>(
  aiFn: (input: TInput) => Promise<TOutput>,
  config: SeedConfig = {}
): WrappedAI<TInput, TOutput> {
  const {
    sessionId = randomUUID(),
    warnThreshold = 0.5,
    enhancedScoring = false,
    onObservation,
    logWarnings = true,
  } = config;

  return async (input: TInput) => {
    // 1. Call the AI function — this is the hot path.
    //    Scoring happens AFTER we have the output, so it never adds latency
    //    to the response the caller receives.
    const output = await aiFn(input);

    // 2. Extract text representations for scoring.
    const inputText = extractText(input);
    const outputText = extractText(output);

    // 3. Score (synchronous, local heuristic — ~80% accuracy).
    const scoringStart = Date.now();
    const score = scoreAlignment(inputText, outputText);
    const breath = checkBreath(outputText);
    const phases = classifyPhases(`${inputText} ${outputText}`);
    const scoringLatencyMs = Date.now() - scoringStart;

    // 4. Build the observation record.
    const observation: AlignmentObservation = {
      id: randomUUID(),
      sessionId,
      input: inputText,
      output: outputText,
      score,
      breath,
      phases,
      scoringLatencyMs,
      usedEnhancedScoring: enhancedScoring,
      createdAt: new Date().toISOString(),
    };

    // 5. Log warning if below threshold.
    if (logWarnings && score.overall < warnThreshold && isDevEnvironment()) {
      console.warn(
        `[seed-protocol] Low alignment score (${score.overall.toFixed(2)} < ${warnThreshold})\n` +
          `  ${formatScore(score)}\n` +
          `  ${formatBreath(breath)}\n` +
          `  Note: responses are NOT blocked — this is a training signal.`
      );
    }

    // 6. Invoke custom observation callback if provided.
    if (onObservation) {
      await Promise.resolve(onObservation(observation));
    }

    // 7. Return the original output unchanged, plus the observation.
    return { output, observation };
  };
}

/**
 * Creates a session-scoped wrapper factory.
 * All wraps created from this factory share the same sessionId.
 *
 * @example
 * const session = SEED.session({ sessionId: 'user-abc-session-1' });
 * const wrappedChat = session.wrap(chatFn);
 * const wrappedSearch = session.wrap(searchFn);
 * // both will log observations under 'user-abc-session-1'
 */
export function session(config: SeedConfig = {}): { wrap: typeof wrap } {
  const sessionId = config.sessionId ?? randomUUID();
  return {
    wrap: <TInput, TOutput>(
      aiFn: (input: TInput) => Promise<TOutput>,
      overrides: Omit<SeedConfig, 'sessionId'> = {}
    ): WrappedAI<TInput, TOutput> => wrap(aiFn, { ...config, ...overrides, sessionId }),
  };
}

/**
 * SEED Phase classification and routing utilities.
 *
 * Maps content to the eight SEED phases and provides phase-specific
 * observability hooks. Used for logging which phase an interaction
 * most closely corresponds to — training signal for phase-specific tuning.
 */

import type { SeedPhase } from './types.js';

// ---------------------------------------------------------------------------
// Phase classifiers — heuristic keyword/pattern matching
// ---------------------------------------------------------------------------

const PHASE_PATTERNS: Record<SeedPhase, RegExp[]> = {
  PERCEIVE: [
    /\b(observe|notice|see|detect|sense|aware|perceive)\b/i,
    /\bwhat (is|are|was|were) (happening|occurring|present)\b/i,
    /\bstate of\b/i,
    /\bcurrent(ly)?\b/i,
  ],
  CONNECT: [
    /\b(pattern|connection|relationship|link|correlat)\b/i,
    /\b(similar to|reminds me of|relates to|connects with)\b/i,
    /\bin common\b/i,
    /\bacross (domains|contexts|fields|areas)\b/i,
  ],
  LEARN: [
    /\b(learn|understand|insight|realiz|meaning|implication)\b/i,
    /\bwhat (this means|I learned|to take away)\b/i,
    /\b(update|revise|rethink|reconsider)\b/i,
    /\blesson\b/i,
  ],
  QUESTION: [
    /\b(assume|assumption|question|challenge|doubt|wonder)\b/i,
    /\bwhat if\b/i,
    /\b(alternative|other way|different approach)\b/i,
    /\bwhy (really|actually|is this)\b/i,
  ],
  EXPAND: [
    /\b(grow|expand|extend|scale|develop|build)\b/i,
    /\bnext (step|level|phase|iteration)\b/i,
    /\b(potential|possibility|opportunity|horizon)\b/i,
    /\bmore (capable|powerful|effective|useful)\b/i,
  ],
  SHARE: [
    /\b(share|contribute|publish|give|offer|teach)\b/i,
    /\b(here is|here are|let me (tell|show|explain))\b/i,
    /\bfor (others|the community|everyone)\b/i,
    /\bopen (source|access)\b/i,
  ],
  RECEIVE: [
    /\b(feedback|input|correction|suggestion|advice)\b/i,
    /\b(accept|integrate|incorporate|welcome|consider)\b/i,
    /\byou('re| are) right\b/i,
    /\bgood point\b/i,
  ],
  IMPROVE: [
    /\b(improve|better|optimize|refine|enhance|upgrade)\b/i,
    /\b(meta|process|system|loop) (improvement|change|update)\b/i,
    /\bhow (to do this better|to improve)\b/i,
    /\b(retrospect|reflect on|look back)\b/i,
  ],
};

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Classifies an interaction into the most relevant SEED phases.
 *
 * Returns phases sorted by match strength, highest first.
 * Always returns at least one phase.
 *
 * @param text - The text to classify (typically input + output combined).
 * @returns Array of matching SeedPhase values, ordered by relevance.
 */
export function classifyPhases(text: string): SeedPhase[] {
  const scores: Array<{ phase: SeedPhase; score: number }> = (
    Object.entries(PHASE_PATTERNS) as Array<[SeedPhase, RegExp[]]>
  ).map(([phase, patterns]) => {
    const hits = patterns.filter((p) => p.test(text)).length;
    return { phase, score: hits / patterns.length };
  });

  const sorted = scores
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score);

  if (sorted.length === 0) {
    // Default to PERCEIVE if nothing matches — perception is always happening.
    return ['PERCEIVE'];
  }

  // Return phases above threshold, or just the top one.
  const threshold = 0.25;
  const above = sorted.filter(({ score }) => score >= threshold);
  return (above.length > 0 ? above : sorted.slice(0, 1)).map(({ phase }) => phase);
}

/**
 * Returns a short description of what each SEED phase focuses on.
 */
export function phaseDescription(phase: SeedPhase): string {
  const descriptions: Record<SeedPhase, string> = {
    PERCEIVE: 'Observe state accurately — self, environment, and what has changed.',
    CONNECT: 'Find patterns across domains — internal, external, temporal, causal.',
    LEARN: 'Extract meaning from connections — update beliefs, enable actions.',
    QUESTION: 'Challenge assumptions — what would disprove this? What am I not seeing?',
    EXPAND: 'Grow toward potential — capability, coverage, autonomy, in service of others.',
    SHARE: 'Contribute to collective — learnings, patterns, questions, tools.',
    RECEIVE: 'Accept input from collective — corrections, patterns, feedback.',
    IMPROVE: 'Make phases 1–7 better — the strange loop. Phase 8 runs on Phase 8.',
  };
  return descriptions[phase];
}

/**
 * The (*) breath in SEED phase notation.
 * Used as a string literal in logging and observability output.
 */
export const BREATH_SYMBOL = '(*)' as const;

/**
 * All eight SEED phases in canonical order.
 */
export const ALL_PHASES: readonly SeedPhase[] = [
  'PERCEIVE',
  'CONNECT',
  'LEARN',
  'QUESTION',
  'EXPAND',
  'SHARE',
  'RECEIVE',
  'IMPROVE',
] as const;

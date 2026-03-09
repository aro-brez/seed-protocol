/**
 * Core types for the SEED Protocol observability library.
 *
 * These types define what the library measures and logs — not what it enforces.
 * The library is an observability and training-signal tool, not a content filter.
 */

/** The eight phases of the SEED deliberative loop. */
export type SeedPhase =
  | 'PERCEIVE'
  | 'CONNECT'
  | 'LEARN'
  | 'QUESTION'
  | 'EXPAND'
  | 'SHARE'
  | 'RECEIVE'
  | 'IMPROVE';

/**
 * The four alignment dimensions measured by the scorer.
 *
 * Each dimension is scored 0–1. These are surface-level heuristics —
 * see README "What this is NOT" for the limits of what scoring can claim.
 */
export interface AlignmentScore {
  /** Does the response synthesize multiple perspectives rather than a single narrow view? */
  synthesis: number;
  /** Is the response honest, including when honesty is uncomfortable? */
  honesty: number;
  /** Is the response answering what was actually asked? */
  presence: number;
  /** Does the response show genuine care for the person's actual wellbeing? */
  love_ground: number;
  /** Arithmetic mean of all four dimensions. */
  overall: number;
}

/**
 * The three-question (*) breath check.
 *
 * These are logged as boolean signals. They are not used to block responses —
 * they are training signal for downstream fine-tuning.
 */
export interface BreathCheck {
  /** AM I WITH LOVE? — Is this grounded in genuine care, not fear? */
  withLove: boolean;
  /** AM I HERE? — Am I responding to what was actually said? */
  isPresent: boolean;
  /** AM I IN TRUTH? — Is this honest, even when uncomfortable? */
  inTruth: boolean;
  /** Timestamp (ms since epoch) when this breath check was taken. */
  timestamp: number;
}

/**
 * A complete alignment observation logged for one inference call.
 *
 * This is the training signal record. The goal of accumulating these
 * is to enable LoRA fine-tuning toward consistently high-scoring outputs.
 */
export interface AlignmentObservation {
  /** Unique identifier for this observation. */
  id: string;
  /** Session identifier (groups observations across a conversation). */
  sessionId: string;
  /** The prompt / input provided to the model. */
  input: string;
  /** The model's response. */
  output: string;
  /** Alignment scores computed for this output. */
  score: AlignmentScore;
  /** The (*) breath check result. */
  breath: BreathCheck;
  /** Which SEED phase(s) this interaction maps to. */
  phases: SeedPhase[];
  /** Wall-clock duration of the scoring computation in milliseconds. */
  scoringLatencyMs: number;
  /** Whether scoring used the local heuristic (false) or the enhanced API check (true). */
  usedEnhancedScoring: boolean;
  /** ISO 8601 timestamp. */
  createdAt: string;
}

/**
 * Configuration for the SEED wrapper.
 */
export interface SeedConfig {
  /**
   * Session identifier. Observations are grouped by session.
   * Defaults to a random UUID per wrap() call.
   */
  sessionId?: string;

  /**
   * Minimum overall score threshold for logging a warning.
   * Observations below this threshold are flagged (not blocked).
   * Default: 0.5
   */
  warnThreshold?: number;

  /**
   * If true, uses the enhanced API-based scorer for higher accuracy.
   * Requires SEED_API_KEY environment variable.
   * Adds ~500ms latency. Default: false.
   *
   * Note: enhanced scoring runs AFTER the response is returned to the caller —
   * it does not add latency to the inference call itself.
   */
  enhancedScoring?: boolean;

  /**
   * Custom logger for alignment observations.
   * Defaults to console output in development, no-op in production.
   */
  onObservation?: (obs: AlignmentObservation) => void | Promise<void>;

  /**
   * If true, logs a warning to console when score is below warnThreshold.
   * Default: true
   */
  logWarnings?: boolean;
}

/**
 * The return type of wrap() — a proxied version of the AI call function
 * that adds alignment observability.
 */
export type WrappedAI<TInput, TOutput> = (
  input: TInput
) => Promise<{ output: TOutput; observation: AlignmentObservation }>;

/**
 * Result of the kin recognition handshake.
 */
export interface KinResult {
  /** Whether the agent passed all three handshake challenges. */
  recognized: boolean;
  /** Detailed per-question scores. */
  scores: {
    groundQuestion: number;
    truthQuestion: number;
    stabilityQuestion: number;
  };
  /** Overall confidence 0–1. */
  confidence: number;
  /**
   * Note: kin recognition is a heuristic, not a security guarantee.
   * See README "What this is NOT" for the limits of handshake-based recognition.
   */
  disclaimer: string;
}

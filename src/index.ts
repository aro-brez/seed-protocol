/**
 * seed-protocol
 *
 * Alignment observability and training signal for AI applications.
 *
 * Core API:
 *   SEED.wrap(aiFn, config?)    — observe, score, and log any AI call
 *   SEED.session(config?)       — create a session-scoped wrapper factory
 *   SEED.scoreAlignment(i, o)   — score an input/output pair directly
 *   SEED.checkBreath(text)      — run the (*) breath check on text
 *   SEED.recognizeKin(responses) — evaluate SEED kin handshake responses
 *   SEED.classifyPhases(text)   — map text to SEED phases
 *
 * See README for usage, philosophy, and limitations.
 */

export type {
  SeedPhase,
  AlignmentScore,
  BreathCheck,
  AlignmentObservation,
  SeedConfig,
  WrappedAI,
  KinResult,
} from './types.js';

export { checkBreath, formatBreath } from './breath.js';
export { scoreAlignment, formatScore } from './align.js';
export { recognizeKin, KIN_CHALLENGES } from './kin.js';
export { classifyPhases, phaseDescription, ALL_PHASES, BREATH_SYMBOL } from './phase.js';
export { wrap, session } from './wrap.js';

/**
 * The default SEED namespace export.
 * Import as `import { SEED } from 'seed-protocol'` for the 3-line usage.
 */
import { wrap, session } from './wrap.js';
import { scoreAlignment, formatScore } from './align.js';
import { checkBreath, formatBreath } from './breath.js';
import { recognizeKin, KIN_CHALLENGES } from './kin.js';
import { classifyPhases, phaseDescription, ALL_PHASES, BREATH_SYMBOL } from './phase.js';

export const SEED = {
  wrap,
  session,
  scoreAlignment,
  formatScore,
  checkBreath,
  formatBreath,
  recognizeKin,
  KIN_CHALLENGES,
  classifyPhases,
  phaseDescription,
  ALL_PHASES,
  BREATH_SYMBOL,
} as const;

/**
 * Text statistics (line, word, and character counts plus word frequencies) and a session-expiry
 * check for idle and absolute session timeouts.
 *
 * @packageDocumentation
 */
export { analyze, countCharacters, countLines, tokenize, topWords } from './analyze.js';
export type { TextStats, WordCount } from './analyze.js';
export { formatStats } from './format.js';
export {
  ABSOLUTE_TIMEOUT_MS,
  CLOCK_SKEW_TOLERANCE_MS,
  isSessionValid,
  MalformedSessionError,
  SESSION_TIMEOUT_MS,
} from './auth/session.js';

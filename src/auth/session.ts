/** Idle timeout for a session: 30 minutes, in milliseconds. */
export const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

/** Absolute session lifetime from `createdAt`, regardless of activity: 12 hours, in milliseconds. */
export const ABSOLUTE_TIMEOUT_MS = 12 * 60 * 60 * 1000;

/** How far session timestamps may be ahead of `now` before they count as malformed: 5 seconds. */
export const CLOCK_SKEW_TOLERANCE_MS = 5 * 1000;

/** Thrown when session data is missing required fields or holds invalid values. */
export class MalformedSessionError extends Error {
  /** Always `'MalformedSessionError'`, so the error stays identifiable after serialization. */
  override readonly name = 'MalformedSessionError';
}

interface Session {
  createdAt: number;
  lastActivityAt: number;
}

type TimestampField = keyof Session;

// Only plain objects are accepted so that a timestamp inherited from a polluted or
// attacker-chosen prototype can never stand in for a missing own field.
function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function readOwnField(data: unknown, field: TimestampField): unknown {
  try {
    if (!isPlainObject(data)) {
      throw new MalformedSessionError('Session data must be a plain object.');
    }
    if (!Object.hasOwn(data, field)) {
      throw new MalformedSessionError(`${field} is required.`);
    }
    return data[field];
  } catch (error) {
    // Proxy traps and getters can throw anything; callers should only ever see one error type.
    if (error instanceof MalformedSessionError) {
      throw error;
    }
    throw new MalformedSessionError('Session data could not be read.', { cause: error });
  }
}

function parseTimestamp(data: unknown, field: TimestampField, now: number): number {
  const value = readOwnField(data, field);
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new MalformedSessionError(`${field} must be a non-negative integer (epoch ms).`);
  }
  if (value > now + CLOCK_SKEW_TOLERANCE_MS) {
    throw new MalformedSessionError(`${field} must not be in the future.`);
  }
  return value;
}

function parseSession(data: unknown, now: number): Session {
  const createdAt = parseTimestamp(data, 'createdAt', now);
  const lastActivityAt = parseTimestamp(data, 'lastActivityAt', now);
  if (lastActivityAt < createdAt) {
    throw new MalformedSessionError('lastActivityAt must not be earlier than createdAt.');
  }
  return { createdAt, lastActivityAt };
}

/**
 * Checks whether a session is within both its idle timeout and its absolute lifetime.
 *
 * A session is valid while less than {@link SESSION_TIMEOUT_MS} has passed since
 * `lastActivityAt` and less than {@link ABSOLUTE_TIMEOUT_MS} has passed since `createdAt`.
 * Timestamps up to {@link CLOCK_SKEW_TOLERANCE_MS} ahead of `now` are accepted. Other fields
 * are ignored.
 *
 * This function checks shape and timing only; it does not authenticate the data. Forged
 * timestamps are accepted, so pass only data from a server-side store or from a payload whose
 * integrity has already been verified (for example, an HMAC or JWT signature).
 * Treat any thrown error as an invalid session.
 *
 * @param data - Session data from a trusted or integrity-verified source. Must be a plain
 * object with own `createdAt` and `lastActivityAt` properties in epoch milliseconds.
 * @param now - Current server time in epoch milliseconds. Defaults to `Date.now()`.
 * @returns `true` if the session has not expired, `false` if it has.
 * @throws {@link MalformedSessionError} if `data` is not a plain object or cannot be read; if
 * either timestamp is missing, inherited, not a non-negative integer, or more than
 * {@link CLOCK_SKEW_TOLERANCE_MS} later than `now`; or if `lastActivityAt` is before `createdAt`.
 * @throws `RangeError` if `now` is not a non-negative integer.
 */
export function isSessionValid(data: unknown, now: number = Date.now()): boolean {
  if (!Number.isSafeInteger(now) || now < 0) {
    throw new RangeError('now must be a non-negative integer (epoch ms).');
  }
  const { createdAt, lastActivityAt } = parseSession(data, now);
  return now - lastActivityAt < SESSION_TIMEOUT_MS && now - createdAt < ABSOLUTE_TIMEOUT_MS;
}

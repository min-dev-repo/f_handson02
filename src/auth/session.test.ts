import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  ABSOLUTE_TIMEOUT_MS,
  CLOCK_SKEW_TOLERANCE_MS,
  isSessionValid,
  MalformedSessionError,
  SESSION_TIMEOUT_MS,
} from './session.js';

const NOW = Date.UTC(2026, 11, 1, 9, 0, 0);

/** A well-formed session idle for `idleMs` and created `ageMs` before `NOW`. */
function session(idleMs: number, ageMs: number = idleMs): Record<string, number> {
  return { createdAt: NOW - ageMs, lastActivityAt: NOW - idleMs };
}

class SessionLike {
  createdAt = NOW;
  lastActivityAt = NOW;
}

function throwingProxy(): object {
  return new Proxy(
    {},
    {
      get() {
        throw new Error('trap');
      },
      getOwnPropertyDescriptor() {
        throw new Error('trap');
      },
    },
  );
}

describe('session constants', () => {
  it.each([
    ['SESSION_TIMEOUT_MS', SESSION_TIMEOUT_MS, 1_800_000],
    ['ABSOLUTE_TIMEOUT_MS', ABSOLUTE_TIMEOUT_MS, 43_200_000],
    ['CLOCK_SKEW_TOLERANCE_MS', CLOCK_SKEW_TOLERANCE_MS, 5_000],
  ])('%s is %d ms', (_name, actual, expected) => {
    expect(actual).toBe(expected);
  });
});

describe('MalformedSessionError', () => {
  it('is an Error with its own name and the given message', () => {
    const error = new MalformedSessionError('bad session');
    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('MalformedSessionError');
    expect(error.message).toBe('bad session');
  });
});

describe('isSessionValid', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ['0 ms', 0],
    ['1 ms', 1],
    ['29:59.999', SESSION_TIMEOUT_MS - 1],
  ])('accepts a session idle for %s', (_label, idle) => {
    expect(isSessionValid(session(idle), NOW)).toBe(true);
  });

  it.each([
    ['exactly 30:00', SESSION_TIMEOUT_MS],
    ['30:00.001', SESSION_TIMEOUT_MS + 1],
    ['24 hours', 24 * 60 * 60 * 1000],
  ])('rejects a session idle for %s', (_label, idle) => {
    expect(isSessionValid(session(idle), NOW)).toBe(false);
  });

  it.each([
    ['just under 12 hours', ABSOLUTE_TIMEOUT_MS - 1, true],
    ['exactly 12 hours', ABSOLUTE_TIMEOUT_MS, false],
    ['over 12 hours', ABSOLUTE_TIMEOUT_MS + 1, false],
  ])('applies the absolute lifetime to an active session %s old', (_label, age, expected) => {
    expect(isSessionValid(session(0, age), NOW)).toBe(expected);
  });

  it('accepts timestamps ahead of now by up to the clock-skew tolerance', () => {
    expect(isSessionValid(session(-CLOCK_SKEW_TOLERANCE_MS), NOW)).toBe(true);
  });

  it('ignores fields other than the timestamps', () => {
    expect(isSessionValid({ ...session(0), userId: 'u1', extra: [1, 2] }, NOW)).toBe(true);
  });

  it('accepts a null-prototype object with own timestamps', () => {
    const data = Object.assign(Object.create(null) as object, session(0));
    expect(isSessionValid(data, NOW)).toBe(true);
  });

  it.each<[string, unknown]>([
    ['null', null],
    ['undefined', undefined],
    ['a string', 'session'],
    ['a number', NOW],
    ['an array', [NOW]],
    ['an object without timestamps', {}],
    ['a session without createdAt', { lastActivityAt: NOW }],
    ['a session without lastActivityAt', { createdAt: NOW }],
    ['a null timestamp', { createdAt: NOW, lastActivityAt: null }],
    ['a string timestamp', { createdAt: String(NOW), lastActivityAt: NOW }],
    ['a NaN timestamp', { createdAt: NOW, lastActivityAt: Number.NaN }],
    ['an Infinity timestamp', { createdAt: NOW, lastActivityAt: Number.POSITIVE_INFINITY }],
    ['a -Infinity timestamp', { createdAt: Number.NEGATIVE_INFINITY, lastActivityAt: NOW }],
    ['a negative timestamp', { createdAt: -1, lastActivityAt: NOW }],
    ['a fractional timestamp', { createdAt: NOW, lastActivityAt: NOW - 0.5 }],
    ['lastActivityAt beyond the skew tolerance', session(-CLOCK_SKEW_TOLERANCE_MS - 1, 0)],
    ['createdAt beyond the skew tolerance', session(0, -CLOCK_SKEW_TOLERANCE_MS - 1)],
    ['lastActivityAt earlier than createdAt', session(2, 1)],
    ['inherited timestamps', Object.create(session(0)) as unknown],
    [
      'a __proto__ payload merged with Object.assign',
      Object.assign({}, JSON.parse(`{"__proto__":${JSON.stringify(session(0))}}`)) as unknown,
    ],
    ['a class instance', new SessionLike()],
    ['a Date', new Date(NOW)],
    ['a Proxy whose traps throw', throwingProxy()],
    [
      'an object whose getter throws',
      {
        get createdAt(): number {
          throw new Error('getter');
        },
        lastActivityAt: NOW,
      },
    ],
  ])('throws MalformedSessionError for %s', (_label, data) => {
    expect(() => isSessionValid(data, NOW)).toThrow(MalformedSessionError);
  });

  it('keeps the original error as the cause when reading the data throws', () => {
    expect(() => isSessionValid(throwingProxy(), NOW)).toThrow(
      expect.objectContaining({ cause: new Error('trap') }),
    );
  });

  it('ignores timestamps added to Object.prototype', () => {
    for (const field of ['createdAt', 'lastActivityAt']) {
      Object.defineProperty(Object.prototype, field, { value: NOW, configurable: true });
    }
    try {
      expect(() => isSessionValid({}, NOW)).toThrow(MalformedSessionError);
    } finally {
      Reflect.deleteProperty(Object.prototype, 'createdAt');
      Reflect.deleteProperty(Object.prototype, 'lastActivityAt');
    }
  });

  it.each<[string, unknown]>([
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['a negative number', -1],
    ['a fraction', NOW + 0.5],
    ['null', null],
    ['a numeric string', String(NOW)],
  ])('throws RangeError when now is %s', (_label, now) => {
    expect(() => isSessionValid({ createdAt: 0, lastActivityAt: 0 }, now as number)).toThrow(
      RangeError,
    );
  });

  it('uses the current time when now is omitted', () => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    expect(isSessionValid(session(SESSION_TIMEOUT_MS - 1))).toBe(true);
    expect(isSessionValid(session(SESSION_TIMEOUT_MS))).toBe(false);
  });
});

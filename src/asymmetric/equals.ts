import { isDeepStrictEqual } from "node:util";
import { isAsymmetricMatcher } from "./asymmetric-matcher.ts";

/**
 * Bookkeeping for the structural fallback: which `[actual, expected]` object
 * pairs have already been walked in the current comparison, so cyclic
 * structures terminate.
 */
type SeenPairs = Map<object, Set<object>>;

/**
 * Jest-compatible equality with asymmetric-matcher awareness.
 *
 * (1) When exactly one side is an asymmetric matcher, the matcher decides via
 * `asymmetricMatch()`; when both are matchers (or neither is), comparison
 * continues structurally. (2) `isDeepStrictEqual` runs first, so every
 * comparison without a matcher is identical to plain `node:util` semantics.
 * (3) When that fast path fails, plain arrays and plain objects (and only
 * those — class instances are a known limitation) are walked structurally so
 * matchers nested inside them still get their say. (4) The walk tracks seen
 * `[actual, expected]` pairs; revisiting a pair is treated as equal so cyclic
 * structures terminate.
 *
 * @param actual - the received value
 * @param expected - the expected value, possibly an asymmetric matcher
 * @returns true when the values are considered equal
 */
export function equals(actual: unknown, expected: unknown): boolean {
  return equalsWithSeen(actual, expected, new Map());
}

/**
 * Recursive core of {@link equals}, carrying the seen-pair set of the
 * fallback walk.
 *
 * @param actual - the received value
 * @param expected - the expected value
 * @param seen - `[actual, expected]` pairs already walked in this comparison
 * @returns true when the values are considered equal
 */
function equalsWithSeen(
  actual: unknown,
  expected: unknown,
  seen: SeenPairs,
): boolean {
  // (1) Exactly one matcher → defer to it. Both matchers → fall through to a
  // structural comparison (their constructors and fields decide).
  if (isAsymmetricMatcher(actual) && !isAsymmetricMatcher(expected)) {
    return actual.asymmetricMatch(expected);
  }
  if (!isAsymmetricMatcher(actual) && isAsymmetricMatcher(expected)) {
    return expected.asymmetricMatch(actual);
  }

  // (2) Fast path: with no lone matcher involved, behaviour is byte-for-byte
  // identical to plain isDeepStrictEqual (cycles, BigInt, Dates, Maps, …).
  if (isDeepStrictEqual(actual, expected)) {
    return true;
  }

  // (3) Fallback walk: only plain arrays and plain objects are traversed, so
  // matchers nested in them are found. Anything else (Date, Map, class
  // instances, primitives, …) is unequal — the known limitation.
  if (isPlainArray(actual) && isPlainArray(expected)) {
    if (isRepeatVisit(seen, actual, expected)) {
      return true;
    }
    if (actual.length !== expected.length) {
      return false;
    }
    // Own enumerable keys too. Presence is checked for every key; values are
    // compared here for non-index keys, while index values (and holes) are
    // handled by the element loop below.
    const actualKeys = enumerableKeys(actual);
    const expectedKeys = enumerableKeys(expected);
    if (actualKeys.length !== expectedKeys.length) {
      return false;
    }
    for (const key of actualKeys) {
      if (!Object.prototype.propertyIsEnumerable.call(expected, key)) {
        return false;
      }
      if (
        !isArrayIndexKey(key) &&
        !equalsWithSeen(actual[key], expected[key], seen)
      ) {
        return false;
      }
    }
    for (let i = 0; i < actual.length; i++) {
      const inActual = i in actual;
      if (inActual !== (i in expected)) {
        return false; // different hole pattern
      }
      if (inActual && !equalsWithSeen(actual[i], expected[i], seen)) {
        return false;
      }
    }
    return true;
  }

  if (isPlainObject(actual) && isPlainObject(expected)) {
    // Mixed prototypes ({} vs Object.create(null)) must stay unequal — the
    // fast path says so for plain comparisons, and the fallback has to agree.
    if (Object.getPrototypeOf(actual) !== Object.getPrototypeOf(expected)) {
      return false;
    }
    if (isRepeatVisit(seen, actual, expected)) {
      return true;
    }
    const actualKeys = enumerableKeys(actual);
    const expectedKeys = enumerableKeys(expected);
    if (actualKeys.length !== expectedKeys.length) {
      return false;
    }
    for (const key of actualKeys) {
      if (!Object.prototype.propertyIsEnumerable.call(expected, key)) {
        return false;
      }
      if (!equalsWithSeen(actual[key], expected[key], seen)) {
        return false;
      }
    }
    return true;
  }

  return false;
}

/**
 * Records the `[actual, expected]` pair as visited.
 *
 * @param seen - the seen-pair set of the current fallback walk
 * @param actual - the received object
 * @param expected - the expected object
 * @returns true when the pair was already visited (cycle → treat as equal)
 */
function isRepeatVisit(seen: SeenPairs, actual: object, expected: object): boolean {
  const visited = seen.get(actual);
  if (visited !== undefined && visited.has(expected)) {
    return true;
  }
  if (visited === undefined) {
    seen.set(actual, new Set([expected]));
  } else {
    visited.add(expected);
  }
  return false;
}

/**
 * Whether a value is a plain array (its prototype is `Array.prototype`).
 *
 * The intersection type lets the fallback read arbitrary own keys — arrays
 * can carry non-index properties, which the key walk compares.
 *
 * @param value - the value to check
 * @returns true for plain arrays only
 */
function isPlainArray(
  value: unknown,
): value is unknown[] & Record<PropertyKey, unknown> {
  return (
    Array.isArray(value) && Object.getPrototypeOf(value) === Array.prototype
  );
}

/**
 * Whether a value is a plain object (prototype `Object.prototype` or
 * `null`) — i.e. exactly what the structural fallback may traverse.
 *
 * @param value - the value to check
 * @returns true for plain objects only
 */
function isPlainObject(value: unknown): value is Record<PropertyKey, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Whether an own key of an array is a canonical array index — one of the
 * keys the element loop already compares (holes included) — as opposed to a
 * string or symbol key like `"extra"` that needs its own value comparison.
 *
 * @param key - an own property key
 * @returns true for canonical indices such as `"0"` or `"42"`
 */
function isArrayIndexKey(key: PropertyKey): boolean {
  if (typeof key !== "string") {
    return false;
  }
  const index = Number(key);
  return (
    Number.isInteger(index) &&
    index >= 0 &&
    index < 2 ** 32 - 1 &&
    String(index) === key
  );
}

/**
 * Own enumerable string and symbol keys of a value, in `Reflect.ownKeys`
 * order.
 *
 * @param value - a plain object
 * @returns its own enumerable keys
 */
function enumerableKeys(value: object): PropertyKey[] {
  return Reflect.ownKeys(value).filter((key) =>
    Object.prototype.propertyIsEnumerable.call(value, key),
  );
}

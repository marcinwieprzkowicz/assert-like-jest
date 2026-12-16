import { inspect } from "node:util";

/**
 * Jest's global brand for asymmetric matchers (`Symbol.for`), shared by the
 * class and the guard so both sides compare against one source of truth.
 */
const ASYMMETRIC_MATCHER_TYPE = Symbol.for("jest.asymmetricMatcher");

/**
 * Base class for Jest-compatible asymmetric matchers.
 *
 * Instances carry the `$$typeof` brand so `isAsymmetricMatcher()` (and the
 * equality engine built on it) can recognize them, and render readably
 * through `format()` via `[inspect.custom]`, which delegates to `toString()`.
 * Subclasses implement `asymmetricMatch()` and override `toString()` with
 * their Jest-style description (e.g. `Any<String>`).
 */
export abstract class AsymmetricMatcher {
  /** Brand recognized by `isAsymmetricMatcher()` and Jest's equality. */
  public readonly $$typeof = ASYMMETRIC_MATCHER_TYPE;

  /**
   * Jest-style description used by failure messages.
   *
   * @returns the matcher's description; defaults to the subclass name
   */
  public toString(): string {
    return this.constructor.name;
  }

  /**
   * Makes `util.inspect` (and therefore `format()`) render this matcher via
   * `toString()` instead of dumping its fields.
   *
   * @returns the result of `toString()`
   */
  public [inspect.custom](): string {
    return this.toString();
  }

  /**
   * Determines whether `other` satisfies this matcher.
   *
   * @param other - the value to test
   * @returns true if `other` matches
   */
  public abstract asymmetricMatch(other: unknown): boolean;
}

/**
 * Type guard for {@link AsymmetricMatcher} instances.
 *
 * Checks the `$$typeof` brand *and* that `asymmetricMatch` is callable, so a
 * plain object carrying the right symbol (an imposter) is rejected.
 *
 * @param value - the value to check
 * @returns true if value is an asymmetric matcher
 */
export function isAsymmetricMatcher(value: unknown): value is AsymmetricMatcher {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const candidate = value as {
    readonly $$typeof?: unknown;
    readonly asymmetricMatch?: unknown;
  };
  return (
    candidate.$$typeof === ASYMMETRIC_MATCHER_TYPE &&
    typeof candidate.asymmetricMatch === "function"
  );
}

import type { Mock } from "node:test";
import { isMockFunction } from "./is-mock-function.ts";
import { buildMockMatchers } from "./matchers/mocks.ts";
import { buildValueMatchers } from "./matchers/build-value-matchers.ts";
import { anything, any } from "./asymmetric/matchers.ts";
import type { AsymmetricMatcher } from "./asymmetric/asymmetric-matcher.ts";
import type {
  LooseMockFunction,
  UnknownFunction,
  MockMatchers,
  ValueMatchers,
} from "./types.ts";

export function mocked<F extends UnknownFunction>(fn: unknown) {
  if (!isMockFunction<F>(fn)) {
    throw new TypeError(
      "mocked() argument must be a Node.js mock function (created via mock.fn())",
    );
  }

  return fn;
}

/**
 * The shape of the `expect` export: the two matcher call signatures plus
 * the asymmetric helpers (`anything`, `any`, and later ones attached by
 * subsequent tasks) hanging off the same function object.
 */
export interface ExpectStatic {
  <F extends UnknownFunction>(fn: Mock<F>): MockMatchers<F> & ValueMatchers;
  (value: unknown): MockMatchers<LooseMockFunction> & ValueMatchers;
  anything(): AsymmetricMatcher;
  any(constructor: Function): AsymmetricMatcher;
}

function expectImpl<F extends UnknownFunction>(
  fn: Mock<F>,
): MockMatchers<F> & ValueMatchers;
function expectImpl(
  value: unknown,
): MockMatchers<LooseMockFunction> & ValueMatchers;
function expectImpl(
  fnOrValue: unknown,
): MockMatchers<LooseMockFunction> & ValueMatchers {
  // Unified Jest-style surface: every input gets both matcher sets. The mock
  // matchers guard at runtime and throw a clear TypeError when called on a
  // non-mock; value matchers work on any value.
  const valueMatchers = buildValueMatchers(fnOrValue);
  const mockMatchers = buildMockMatchers<LooseMockFunction>(fnOrValue);
  return {
    ...valueMatchers,
    ...mockMatchers,
    not: withClearNegationErrors({
      ...valueMatchers.not,
      ...mockMatchers.not,
    }),
  };
}

export const expect: ExpectStatic = Object.assign(expectImpl, {
  anything,
  any,
});

/**
 * Wraps the merged `.not` object so accessing a matcher that has no
 * negation yet throws a clear error instead of "is not a function".
 *
 * @param negated - the merged negated matchers object
 * @returns a proxy that throws on unknown matcher properties
 */
function withClearNegationErrors<T extends object>(negated: T): T {
  return new Proxy(negated, {
    get(target, prop) {
      // Symbols (inspection etc.) and `then` (thenable detection) pass
      // through untouched; existing matchers resolve normally.
      if (
        typeof prop === "symbol" ||
        prop === "then" ||
        Reflect.has(target, prop)
      ) {
        return Reflect.get(target, prop);
      }
      throw new Error(`Cannot negate matcher "${prop}" yet.`);
    },
  });
}

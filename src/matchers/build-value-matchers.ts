import assert, { type AssertPredicate } from "node:assert";
import { isFunction } from "../utils/is-function.ts";
import { equals } from "../asymmetric/equals.ts";
import { buildNotMatchers } from "./build-not-matchers.ts";
import type { ValueMatchers } from "../types.ts";
import { validateConstructor } from "./validate-constructor.ts";
import { isInstanceOf } from "./is-instance-of.ts";
import { containsDeep } from "../utils/contain-deep.ts";
import { describeValue } from "../utils/describe-value.ts";
import { getLength } from "../utils/get-length.ts";
import { format } from "../utils/format.ts";

/**
 * Creates the main value matchers object.
 */
export function buildValueMatchers(actual: unknown): ValueMatchers {
  return {
    not: buildNotMatchers(actual),

    toBe(expected: unknown) {
      assert.strictEqual(actual, expected);
    },

    toEqual(expected: unknown) {
      assert.ok(
        equals(actual, expected),
        `Expected ${format(actual)} to be deeply equal to ${format(expected)}`,
      );
    },

    toStrictEqual(expected: unknown) {
      assert.ok(
        equals(actual, expected),
        `Expected ${format(actual)} to be strictly deeply equal to ${format(expected)}`,
      );
    },

    toThrow(error: AssertPredicate) {
      if (!isFunction(actual)) {
        throw new TypeError("toThrow() expects a function");
      }

      assert.throws(actual, error);
    },

    toBeNull() {
      assert.strictEqual(actual, null);
    },

    toBeDefined() {
      assert.ok(actual !== undefined, "Expected value to be defined");
    },

    toBeUndefined() {
      assert.strictEqual(actual, undefined, "Expected value to be undefined");
    },

    toHaveLength(receivedLength: number) {
      const length = getLength(actual);
      assert.strictEqual(
        length,
        receivedLength,
        `Expected value to have length ${String(receivedLength)}, but received ${String(length)}`,
      );
    },

    toContainEqual(item: unknown) {
      if (typeof actual !== "string" && !Array.isArray(actual)) {
        throw new TypeError(
          `toContainEqual() expects an array or string, received ${typeof actual}`,
        );
      }

      assert.ok(
        containsDeep(actual, item),
        typeof actual === "string"
          ? `Expected value to contain substring ${format(item)}`
          : `Expected value to contain element deeply equal to ${format(item)}`,
      );
    },

    toBeInstanceOf(klass: Function) {
      validateConstructor(klass, "toBeInstanceOf");
      assert.ok(
        isInstanceOf(actual, klass),
        `Expected ${describeValue(actual)} to be an instance of ${klass.name}`,
      );
    },
  };
}

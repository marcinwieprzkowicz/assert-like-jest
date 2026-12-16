import assert from "node:assert";
import type { NegatedValueMatchers } from "../types.ts";
import { validateConstructor } from "./validate-constructor.ts";
import { isInstanceOf } from "./is-instance-of.ts";
import { describeValue } from "../utils/describe-value.ts";
import { getLength } from "../utils/get-length.ts";
import { containsDeep } from "../utils/contain-deep.ts";
import { format } from "../utils/format.ts";

/**
 * Creates the negated matchers object used by `.not`.
 */
export function buildNotMatchers(notActual: unknown): NegatedValueMatchers {
  return {
    toBeNull() {
      assert.ok(notActual !== null, "Expected value not to be null");
    },

    toBeDefined() {
      assert.ok(notActual === undefined, "Expected value to be undefined");
    },

    toBeUndefined() {
      assert.notStrictEqual(
        notActual,
        undefined,
        "Expected value to be defined",
      );
    },

    toHaveLength(receivedLength: number) {
      const length = getLength(notActual);
      assert.notStrictEqual(
        length,
        receivedLength,
        `Expected value not to have length ${String(receivedLength)}, but received ${String(length)}`,
      );
    },

    toContainEqual(item: unknown) {
      if (typeof notActual !== "string" && !Array.isArray(notActual)) {
        throw new TypeError(
          `toContainEqual() expects an array or string, received ${typeof notActual}`,
        );
      }

      assert.ok(
        !containsDeep(notActual, item),
        typeof notActual === "string"
          ? `Expected value not to contain substring ${format(item)}`
          : `Expected value not to contain element deeply equal to ${format(item)}`,
      );
    },

    toBeInstanceOf(klass: Function) {
      validateConstructor(klass, "toBeInstanceOf");
      assert.ok(
        !isInstanceOf(notActual, klass),
        `Expected ${describeValue(notActual)} not to be an instance of ${klass.name}`,
      );
    },
  };
}

import assert from "node:assert";
import { isMockFunction } from "../is-mock-function.ts";
import { equals } from "../asymmetric/equals.ts";
import { format } from "../utils/format.ts";
import type { UnknownFunction } from "../types.ts";

type ExpectedArguments<F extends UnknownFunction> = [
  ...Parameters<F>,
  ...unknown[],
];

export function buildMockMatchers<F extends UnknownFunction>(fn: unknown) {
  return {
    toHaveBeenCalled() {
      if (isMockFunction<F>(fn)) {
        const actual = fn.mock.calls.length;
        assert(
          actual > 0,
          "Expected mock to have been called, but it was not",
        );
      } else {
        throw new TypeError(
          "toHaveBeenCalled() expects a Node.js mock function",
        );
      }
    },

    toHaveBeenCalledTimes(count: number) {
      if (isMockFunction<F>(fn)) {
        const actual = fn.mock.calls.length;
        assert.strictEqual(
          actual,
          count,
          `Expected ${count.toString()} calls, but received ${actual.toString()}`,
        );
      } else {
        throw new TypeError(
          "toHaveBeenCalledTimes() expects a Node.js mock function",
        );
      }
    },

    toHaveBeenCalledWith(...values: ExpectedArguments<F>) {
      if (isMockFunction<F>(fn)) {
        const { calls } = fn.mock;
        const match = calls.some((_call) => {
          if (_call.arguments.length !== values.length) return false;
          return values.every((value, index) =>
            equals(_call.arguments[index], value),
          );
        });
        assert.ok(
          match,
          `Expected fn to have been called with ${format(values)}, but calls were: ${format(calls.map((c) => c.arguments))}`,
        );
      } else {
        throw new TypeError(
          "toHaveBeenCalledWith() expects a Node.js mock function",
        );
      }
    },

    toHaveBeenLastCalledWith(...values: ExpectedArguments<F>) {
      if (isMockFunction<F>(fn)) {
        const { calls } = fn.mock;
        assert(
          calls.length > 0,
          "Expected mock to have been called at least once",
        );
        const lastCallArgs = calls[calls.length - 1].arguments;
        assert.ok(
          equals(lastCallArgs, values),
          `Expected last call arguments to equal ${format(values)}, but received ${format(lastCallArgs)}`,
        );
      } else {
        throw new TypeError(
          "toHaveBeenLastCalledWith() expects a Node.js mock function",
        );
      }
    },

    lastCall(): unknown[] {
      if (isMockFunction<F>(fn)) {
        const { calls } = fn.mock;
        assert(
          calls.length > 0,
          "Expected mock to have been called at least once",
        );
        return calls[calls.length - 1].arguments;
      } else {
        throw new TypeError("lastCall() expects a Node.js mock function");
      }
    },

    get not() {
      return {
        toHaveBeenCalled() {
          if (isMockFunction<F>(fn)) {
            const actual = fn.mock.calls.length;
            assert(
              actual === 0,
              `Expected mock not to have been called, but it was called ${actual.toString()} time(s)`,
            );
          } else {
            throw new TypeError(
              "not.toHaveBeenCalled() expects a Node.js mock function",
            );
          }
        },
      };
    },
  };
}

import { describe, it, mock } from "node:test";
import { expect } from "./assertions.ts";
import { isMockFunction } from "./is-mock-function.ts";

describe("isMockFunction", () => {
  describe("returns true for Node.js mock functions", () => {
    it("freshly created mock.fn()", () => {
      expect(isMockFunction(mock.fn())).toBe(true);
    });

    it("mock.fn() that has been called", () => {
      const fn = mock.fn((a: number, b: number) => a + b);
      fn(1, 2);
      expect(isMockFunction(fn)).toBe(true);
    });

    it("keeps recognizing a mock after calls are recorded", () => {
      const fn = mock.fn();
      fn("first");
      fn("second");
      expect(isMockFunction(fn)).toBe(true);
      expect(fn).toHaveBeenCalledTimes(2);
    });
  });

  describe("returns false for non-mock functions", () => {
    it("regular function declaration", () => {
      function foo() {}
      expect(isMockFunction(foo)).toBe(false);
    });

    it("arrow function", () => {
      const fn = () => {};
      expect(isMockFunction(fn)).toBe(false);
    });

    it("async function", () => {
      const fn = async () => {};
      expect(isMockFunction(fn)).toBe(false);
    });

    it("function-like imposter object", () => {
      const imposter = {
        call: () => {},
        apply: () => {},
        toString: () => "[object Function]",
      };
      expect(isMockFunction(imposter)).toBe(false);
    });
  });

  describe("returns false for non-function values", () => {
    it("object", () => {
      expect(isMockFunction({})).toBe(false);
    });

    it("null", () => {
      expect(isMockFunction(null)).toBe(false);
    });

    it("undefined", () => {
      expect(isMockFunction(undefined)).toBe(false);
    });

    it("string", () => {
      expect(isMockFunction("mock")).toBe(false);
    });

    it("number", () => {
      expect(isMockFunction(42)).toBe(false);
    });
  });

  describe("returns false for malformed mock shapes", () => {
    it("object shaped like a mock context but not callable", () => {
      expect(isMockFunction({ mock: { calls: [] } })).toBe(false);
    });

    it("function with a null mock property", () => {
      const fn = () => {};
      Object.defineProperty(fn, "mock", { value: null });
      expect(isMockFunction(fn)).toBe(false);
    });

    it("function with an undefined mock property", () => {
      const fn = () => {};
      Object.defineProperty(fn, "mock", { value: undefined });
      expect(isMockFunction(fn)).toBe(false);
    });

    it("function with a non-array calls property", () => {
      const fn = () => {};
      Object.defineProperty(fn, "mock", { value: { calls: "nope" } });
      expect(isMockFunction(fn)).toBe(false);
    });

    it("function with a mock property missing calls", () => {
      const fn = () => {};
      Object.defineProperty(fn, "mock", { value: {} });
      expect(isMockFunction(fn)).toBe(false);
    });

    it("function whose mock property is itself a function", () => {
      const fn = () => {};
      Object.defineProperty(fn, "mock", {
        value: Object.assign(() => {}, { calls: [] }),
      });
      expect(isMockFunction(fn)).toBe(false);
    });
  });
});

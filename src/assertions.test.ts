import { describe, it } from "node:test";
import { expect } from "./assertions.ts";

describe("expect", () => {
  it("exposes value matchers on any input", () => {
    expect(42).toBe(42);
    expect("hello").toHaveLength(5);
  });

  it("guards mock matchers with a clear TypeError on non-mocks", () => {
    const fn = () => { expect(42).toHaveBeenCalledTimes(1); };
    expect(fn).toThrow(/expects a Node.js mock function/);
  });

  it("throws a clear error for negations that do not exist yet", () => {
    const not = expect(1).not as unknown as Record<
      string,
      (...args: unknown[]) => void
    >;
    const fn = () => { not.toBe(2); };
    expect(fn).toThrow(/Cannot negate matcher "toBe"/);
    const fn2 = () => { not.toEqual({}); };
    expect(fn2).toThrow(/Cannot negate matcher "toEqual"/);
  });
});

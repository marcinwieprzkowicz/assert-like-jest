import assert from "node:assert";
import { describe, it, mock } from "node:test";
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

describe("expect asymmetric helpers", () => {
  it("are attached to expect", () => {
    assert.strictEqual(typeof expect.anything, "function");
    assert.strictEqual(typeof expect.any, "function");
    assert.ok(expect.any(String).asymmetricMatch("x"));
    assert.ok(!expect.anything().asymmetricMatch(null));
  });

  it("keeps expect callable with matcher overloads", () => {
    expect({ a: 1 }).toEqual({ a: 1 });                 // value overload still works
    const fn = mock.fn((x: number) => x * 2);
    fn(42);
    expect(fn).toHaveBeenCalledTimes(1);                // mock overload still works
    expect(fn).toHaveBeenCalledWith(42);
  });
});

import { describe, it } from "node:test";
import { buildValueMatchers } from "./build-value-matchers.ts";
import { any } from "../asymmetric/matchers.ts";

describe("buildValueMatchers", () => {
  describe("toBe", () => {
    it("passes for identical values", () => {
      buildValueMatchers(42).toBe(42);
      const obj = { a: 1 };
      buildValueMatchers(obj).toBe(obj);
    });

    it("fails for different values", () => {
      const fn = () => { buildValueMatchers(1).toBe(2); };
      buildValueMatchers(fn).toThrow();
      const fn2 = () => { buildValueMatchers({ a: 1 }).toBe({ a: 1 }); };
      buildValueMatchers(fn2).toThrow();
    });
  });

  describe("toEqual", () => {
    it("passes for deeply equal values", () => {
      buildValueMatchers({ a: 1, b: [2] }).toEqual({ a: 1, b: [2] });
      buildValueMatchers("hello").toEqual("hello");
    });

    it("fails on mismatch", () => {
      const fn = () => { buildValueMatchers({ a: 1 }).toEqual({ a: 2 }); };
      buildValueMatchers(fn).toThrow(/to be deeply equal/);
      const fn2 = () => { buildValueMatchers({ a: 1 }).toEqual({ a: "1" }); };
      buildValueMatchers(fn2).toThrow();
    });
  });

  describe("toStrictEqual", () => {
    it("passes for strict deep equality", () => {
      buildValueMatchers(1).toStrictEqual(1);
      buildValueMatchers({ a: 1 }).toStrictEqual({ a: 1 });
    });

    it("fails on type mismatch", () => {
      const fn = () => { buildValueMatchers(1).toStrictEqual("1"); };
      buildValueMatchers(fn).toThrow();
      const fn2 = () => { buildValueMatchers(undefined).toStrictEqual(null); };
      buildValueMatchers(fn2).toThrow();
    });
  });

  describe("toThrow", () => {
    it("passes when the function throws a matching error", () => {
      buildValueMatchers(() => { throw new Error("boom"); }).toThrow(/boom/);
      buildValueMatchers(() => { throw new Error("boom"); }).toThrow();
      buildValueMatchers(() => { throw new TypeError("boom"); }).toThrow(TypeError);
    });

    it("fails when the function does not throw", () => {
      const fn = () => { buildValueMatchers(() => {}).toThrow(); };
      buildValueMatchers(fn).toThrow();
    });

    it("fails when the error does not match", () => {
      const fn = () => { buildValueMatchers(() => { throw new Error("boom"); }).toThrow(/bang/); };
      buildValueMatchers(fn).toThrow();
    });

    it("throws TypeError for non-functions", () => {
      const fn = () => { buildValueMatchers(42).toThrow(); };
      buildValueMatchers(fn).toThrow(/expects a function/);
    });
  });

  describe("toBeNull", () => {
    it("passes for null", () => {
      buildValueMatchers(null).toBeNull();
    });

    it("fails for non-null values", () => {
      const fn = () => { buildValueMatchers(42).toBeNull(); };
      buildValueMatchers(fn).toThrow();
      const fn2 = () => { buildValueMatchers("hello").toBeNull(); };
      buildValueMatchers(fn2).toThrow();
      const fn3 = () => { buildValueMatchers(undefined).toBeNull(); };
      buildValueMatchers(fn3).toThrow();
    });
  });

  describe("toBeDefined", () => {
    it("passes for non-undefined values", () => {
      buildValueMatchers(42).toBeDefined();
      buildValueMatchers("hello").toBeDefined();
      buildValueMatchers(null).toBeDefined();
      buildValueMatchers({}).toBeDefined();
    });

    it("fails for undefined", () => {
      const fn = () => { buildValueMatchers(undefined).toBeDefined(); };
      buildValueMatchers(fn).toThrow();
    });
  });

  describe("toBeUndefined", () => {
    it("passes for undefined", () => {
      buildValueMatchers(undefined).toBeUndefined();
    });

    it("fails for defined values", () => {
      const fn = () => { buildValueMatchers(42).toBeUndefined(); };
      buildValueMatchers(fn).toThrow(/Expected value to be undefined/);
      const fn2 = () => { buildValueMatchers(null).toBeUndefined(); };
      buildValueMatchers(fn2).toThrow();
      const fn3 = () => { buildValueMatchers("").toBeUndefined(); };
      buildValueMatchers(fn3).toThrow();
    });
  });

  describe("toHaveLength", () => {
    it("passes for strings", () => {
      buildValueMatchers("hello").toHaveLength(5);
      buildValueMatchers("abc").toHaveLength(3);
    });

    it("passes for arrays", () => {
      buildValueMatchers([1, 2, 3]).toHaveLength(3);
      buildValueMatchers([]).toHaveLength(0);
    });

    it("fails for values without .length", () => {
      const fn = () => { buildValueMatchers(42).toHaveLength(5); };
      buildValueMatchers(fn).toThrow(/Expected value with .length/);
    });

    it("fails for wrong length", () => {
      const fn = () => { buildValueMatchers("hello").toHaveLength(3); };
      buildValueMatchers(fn).toThrow();
    });

    it("works for array-like objects", () => {
      buildValueMatchers({ length: 2 }).toHaveLength(2);
      const fn = () => { buildValueMatchers({ length: 2 }).toHaveLength(3); };
      buildValueMatchers(fn).toThrow();
      const fn2 = () => { buildValueMatchers({}).toHaveLength(1); };
      buildValueMatchers(fn2).toThrow(/Expected value with .length/);
    });
  });

  describe("toContainEqual", () => {
    it("passes when item is in array", () => {
      buildValueMatchers([1, 2, 3]).toContainEqual(2);
      buildValueMatchers([{ a: 1 }, { a: 2 }]).toContainEqual({ a: 1 });
    });

    it("passes when item is in string (substring match)", () => {
      buildValueMatchers("hello world").toContainEqual("world");
    });

    it("fails when item is not in array", () => {
      const fn = () => { buildValueMatchers([1, 2, 3]).toContainEqual(4); };
      buildValueMatchers(fn).toThrow(/Expected value to contain/);
    });

    it("fails for non-array/non-string values", () => {
      const fn = () => { buildValueMatchers(42).toContainEqual(1); };
      buildValueMatchers(fn).toThrow(/expects an array or string/);
    });

    it("string branch: fails for non-array/non-string values", () => {
      const fn = () => { buildValueMatchers(42).not.toContainEqual(1); };
      buildValueMatchers(fn).toThrow(/expects an array or string/);
    });

    it("does deep equality comparison", () => {
      buildValueMatchers([{ a: 1 }, { a: 2 }]).toContainEqual({ a: 1 });
    });

    it("does deep equality comparison with nested objects", () => {
      buildValueMatchers([{ a: { b: 1 } }]).toContainEqual({ a: { b: 1 } });
    });
  });

  describe("toBeInstanceOf", () => {
    it("passes for actual instances", () => {
      buildValueMatchers(new Error()).toBeInstanceOf(Error);
      buildValueMatchers([]).toBeInstanceOf(Array);
    });

    it("fails for non-instances", () => {
      const fn = () => { buildValueMatchers(42).toBeInstanceOf(Error); };
      buildValueMatchers(fn).toThrow();
      const fn2 = () => { buildValueMatchers("hello").toBeInstanceOf(Error); };
      buildValueMatchers(fn2).toThrow();
    });

    it("rejects non-constructor arguments", () => {
      const fn = () => { buildValueMatchers(new Error()).toBeInstanceOf(42 as unknown as Function); };
      buildValueMatchers(fn).toThrow(/expects a class or constructor/);
      const fn2 = () => { buildValueMatchers(new Error()).not.toBeInstanceOf("nope" as unknown as Function); };
      buildValueMatchers(fn2).toThrow(/expects a class or constructor/);
    });

    it("keeps the matcher name in the constructor validation message", () => {
      const fn = () => { buildValueMatchers(new Error()).toBeInstanceOf(42 as unknown as Function); };
      buildValueMatchers(fn).toThrow(/toBeInstanceOf\(\) expects a class or constructor/);
    });

    it("accepts bound constructors", () => {
      class Bound {
        value = 1;
      }
      const bound = Bound.bind(null);
      buildValueMatchers(new Bound()).toBeInstanceOf(bound);
      buildValueMatchers(new Bound()).not.toBeInstanceOf(String);
    });

    it("rejects arrow functions with a clear error", () => {
      const fn = () => { buildValueMatchers({}).toBeInstanceOf(() => {}); };
      buildValueMatchers(fn).toThrow(/expects a class or constructor/);
      const fn2 = () => { buildValueMatchers({}).not.toBeInstanceOf(() => {}); };
      buildValueMatchers(fn2).toThrow(/expects a class or constructor/);
    });
  });

  describe("complex values in failure messages", () => {
    it("toContainEqual passes with BigInt items", () => {
      buildValueMatchers([1n]).toContainEqual(1n);
      buildValueMatchers([1n]).not.toContainEqual(2n);
    });

    it("toContainEqual passes with circular items", () => {
      const circular: Record<string, unknown> = {};
      circular.self = circular;
      buildValueMatchers([circular]).toContainEqual(circular);
      buildValueMatchers([circular]).not.toContainEqual({ other: true });
    });

    it("toEqual passes with BigInt values", () => {
      buildValueMatchers({ a: 1n }).toEqual({ a: 1n });
      buildValueMatchers({ a: 1n }).toStrictEqual({ a: 1n });
    });

    it("reports BigInt items readably when the assertion fails", () => {
      const fn = () => { buildValueMatchers([1n]).toContainEqual(2n); };
      buildValueMatchers(fn).toThrow(/2n/);
      const fn2 = () => { buildValueMatchers([1n]).not.toContainEqual(1n); };
      buildValueMatchers(fn2).toThrow(/1n/);
    });
  });

  describe("asymmetric matchers in value matchers", () => {
    it("toEqual defers to nested matchers", () => {
      buildValueMatchers({ id: 1, name: "a" }).toEqual({ id: any(Number), name: any(String) });
      const fn = () => { buildValueMatchers({ id: "x" }).toEqual({ id: any(Number) }); };
      buildValueMatchers(fn).toThrow();
    });

    it("toEqual honors matchers on the received side (Review Focus #3)", () => {
      buildValueMatchers({ id: any(Number) }).toEqual({ id: 1 });
    });

    it("toStrictEqual and toContainEqual accept nested matchers", () => {
      buildValueMatchers({ n: 1 }).toStrictEqual({ n: any(Number) });
      buildValueMatchers([1, "two"]).toContainEqual(any(String));
    });

    it("renders matchers readably in failure messages (Review Focus #5)", () => {
      const fn = () => { buildValueMatchers({ id: "x" }).toEqual({ id: any(Number) }); };
      buildValueMatchers(fn).toThrow(/Any<Number>/);
    });

    it("no-matcher comparisons unchanged (Review Focus #1)", () => {
      const fn = () => { buildValueMatchers(new Date(1)).toEqual(new Date(2)); };
      buildValueMatchers(fn).toThrow(/deeply equal/);
      buildValueMatchers({ a: 1 }).toEqual({ a: 1 });
    });

    // Review Focus #1: the known limitation is pinned, not accidental.
    it("does not nest matchers inside class instances (known limitation)", () => {
      class Config {
        public port: unknown;

        public constructor(port: unknown) {
          this.port = port;
        }
      }
      const fn = () => { buildValueMatchers(new Config(any(Number))).toEqual(new Config(8080)); };
      buildValueMatchers(fn).toThrow();
      buildValueMatchers(new Config(8080)).toEqual(new Config(8080));
    });
  });
});

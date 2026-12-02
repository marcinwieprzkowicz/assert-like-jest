import { describe, it } from "node:test";
import { buildNotMatchers } from "./build-not-matchers.ts";
import { buildValueMatchers } from "./build-value-matchers.ts";

describe("buildNotMatchers", () => {
  describe("not.toBeNull", () => {
    it("passes for non-null values", () => {
      buildNotMatchers(42).toBeNull();
      buildNotMatchers("hello").toBeNull();
    });

    it("fails for null", () => {
      const fn = () => { buildNotMatchers(null).toBeNull(); };
      buildValueMatchers(fn).toThrow();
    });
  });

  describe("not.toBeDefined", () => {
    it("passes for undefined", () => {
      buildNotMatchers(undefined).toBeDefined();
    });

    it("fails for defined values", () => {
      const fn = () => { buildNotMatchers(42).toBeDefined(); };
      buildValueMatchers(fn).toThrow(/Expected value to be undefined/);
      const fn2 = () => { buildNotMatchers("hello").toBeDefined(); };
      buildValueMatchers(fn2).toThrow();
      const fn3 = () => { buildNotMatchers(null).toBeDefined(); };
      buildValueMatchers(fn3).toThrow();
    });
  });

  describe("not.toBeUndefined", () => {
    it("passes for defined values", () => {
      buildNotMatchers(42).toBeUndefined();
      buildNotMatchers("hello").toBeUndefined();
      buildNotMatchers(null).toBeUndefined();
    });

    it("fails for undefined", () => {
      const fn = () => { buildNotMatchers(undefined).toBeUndefined(); };
      buildValueMatchers(fn).toThrow(/Expected value to be defined/);
    });
  });

  describe("not.toHaveLength", () => {
    it("passes for strings", () => {
      buildNotMatchers("hello").toHaveLength(10);
    });

    it("passes for arrays", () => {
      buildNotMatchers([1, 2, 3]).toHaveLength(7);
    });

    it("fails for values without .length", () => {
      const fn = () => { buildNotMatchers(42).toHaveLength(1); };
      buildValueMatchers(fn).toThrow(/Expected value with .length/);
    });

    it("fails when lengths are equal", () => {
      const fn = () => { buildNotMatchers("hello").toHaveLength(5); };
      buildValueMatchers(fn).toThrow(/not to have length 5/);
      const fn2 = () => { buildNotMatchers([1, 2]).toHaveLength(2); };
      buildValueMatchers(fn2).toThrow(/not to have length 2/);
    });
  });

  describe("not.toContainEqual", () => {
    it("passes when item is not in array", () => {
      buildNotMatchers([1, 2, 3]).toContainEqual(4);
    });

    it("fails when item is in array", () => {
      const fn = () => { buildNotMatchers([1, 2, 3]).toContainEqual(2); };
      buildValueMatchers(fn).toThrow(/Expected value not to contain/);
    });

    it("passes when substring is not in string", () => {
      buildNotMatchers("hello world").toContainEqual("nope");
    });

    it("fails when substring is in string", () => {
      const fn = () => { buildNotMatchers("hello").toContainEqual("ell"); };
      buildValueMatchers(fn).toThrow(/Expected value not to contain substring/);
    });
  });

  describe("not.toBeInstanceOf", () => {
    it("passes for non-instances", () => {
      buildNotMatchers(42).toBeInstanceOf(String);
      buildNotMatchers("hello").toBeInstanceOf(Array);
    });

    it("fails for actual instances", () => {
      const fn = () => { buildNotMatchers(new String("hello")).toBeInstanceOf(String); };
      buildValueMatchers(fn).toThrow();
    });
  });
});

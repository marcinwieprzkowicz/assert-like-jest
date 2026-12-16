import { describe, it } from "node:test";
import assert from "node:assert";
import { any, anything } from "./matchers.ts";

describe("anything", () => {
  it("matches everything except null and undefined", () => {
    const m = anything();
    assert.ok(!m.asymmetricMatch(null));
    assert.ok(!m.asymmetricMatch(undefined));
    for (const v of [0, "", false, NaN, {}, [], 0n] as unknown[]) {
      assert.ok(m.asymmetricMatch(v), `should match ${String(v)}`);
    }
    assert.strictEqual(m.toString(), "Anything");
  });
});

describe("any", () => {
  it("matches primitive types and boxed instances", () => {
    assert.ok(any(String).asymmetricMatch("x"));
    assert.ok(any(String).asymmetricMatch(new String("x")));
    assert.ok(!any(String).asymmetricMatch(42));
    assert.ok(any(Number).asymmetricMatch(42));
    assert.ok(any(Boolean).asymmetricMatch(false));
    assert.ok(any(BigInt).asymmetricMatch(1n));
    assert.ok(any(Symbol).asymmetricMatch(Symbol("s")));
    assert.ok(any(Function).asymmetricMatch(() => {}));
    assert.ok(any(Object).asymmetricMatch({}));
    assert.ok(!any(Object).asymmetricMatch(42));
    assert.ok(any(Array).asymmetricMatch([1]));
    assert.ok(!any(Array).asymmetricMatch({ length: 1 }));
  });

  it("uses instanceof for other constructors", () => {
    class Foo {
      value = 1;
    }
    assert.ok(any(Foo).asymmetricMatch(new Foo()));
    assert.ok(!any(Foo).asymmetricMatch({}));
    assert.strictEqual(any(Foo).toString(), "Any<Foo>");
  });

  it("throws TypeError for a non-function constructor (Review Focus #4)", () => {
    assert.throws(() => any(42 as unknown as Function), /any\(\) expects a class or constructor/);
  });
});

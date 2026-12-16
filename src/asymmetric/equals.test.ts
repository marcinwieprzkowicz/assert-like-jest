import { describe, it } from "node:test";
import assert from "node:assert";
import { equals } from "./equals.ts";
import { AsymmetricMatcher } from "./asymmetric-matcher.ts";

// Note: parameter properties (`constructor(private x)`) are not erasable
// syntax, so the mandated `--experimental-strip-types` runner rejects them;
// the field is declared explicitly instead.
class Always extends AsymmetricMatcher {
  private readonly sample: unknown;
  public constructor(sample: unknown) { super(); this.sample = sample; }
  public asymmetricMatch(): boolean { return true; }
  public override toString(): string { return `Always(${String(this.sample)})`; }
}
class Never extends AsymmetricMatcher {
  private readonly sample: unknown;
  public constructor(sample: unknown) { super(); this.sample = sample; }
  public asymmetricMatch(): boolean { return false; }
  public override toString(): string { return `Never(${String(this.sample)})`; }
}

describe("equals", () => {
  // Review Focus #1: no-matcher comparisons are unchanged
  it("still distinguishes non-plain values without matchers", () => {
    assert.ok(!equals(new Date(1), new Date(2)));
    assert.ok(equals(new Date(1), new Date(1)));
    assert.ok(!equals(new Map([["a", 1]]), new Map([["a", 2]])));
    assert.ok(!equals(/a/, /b/));
    assert.ok(!equals(new Set([1]), new Set([2])));
    assert.ok(!equals({}, Object.create(null)));
    assert.ok(equals(Object.create(null), Object.create(null)));
    // Arrays don't satisfy string index signatures, so the pin fixture is
    // typed as an array intersected with an optional own property instead.
    const withExtra: number[] & { extra?: unknown } = [1]; withExtra.extra = 2;
    assert.ok(!equals(withExtra, [1]));
    const otherExtra: number[] & { extra?: unknown } = [1]; otherExtra.extra = 3;
    assert.ok(!equals(withExtra, otherExtra));
  });
  it("handles BigInt, cycles, sparse arrays, symbol keys as before", () => {
    assert.ok(equals(10n, 10n));
    assert.ok(!equals(10n, 11n));
    const a: Record<string, unknown> = {}; a.self = a;
    const b: Record<string, unknown> = {}; b.self = b;
    assert.ok(equals(a, b));
    // The hole-vs-undefined distinction is the pinned behaviour under test.
    // eslint-disable-next-line no-sparse-arrays
    assert.ok(!equals([, 1], [undefined, 1]));
    const s = Symbol("s");
    assert.ok(equals({ [s]: 1 }, { [s]: 1 }));
    assert.ok(!equals({ [s]: 1 }, { [s]: 2 }));
  });

  // Review Focus #3: matcher on expected side
  it("defers to a matcher on the expected side", () => {
    assert.ok(equals("x", new Always("x")));
    assert.ok(!equals("x", new Never("x")));
    assert.ok(equals({ a: 1, b: 2 }, { a: 1, b: new Always(2) }));
    assert.ok(equals([1, 2], [new Always(1), 2]));
  });

  // Review Focus #3: matcher on the received side (Jest checks both sides)
  it("defers to a matcher on the received side", () => {
    assert.ok(equals(new Always("x"), "x"));
    assert.ok(equals({ id: new Always(0) }, { id: 1 }));
  });

  it("falls through to structural compare when both sides are matchers", () => {
    assert.ok(!equals(new Always(1), new Never(2)));
    assert.ok(equals(new Always(1), new Always(1)));
  });

  // Review Focus #1: the known limitation is pinned, not accidental
  it("does not nest matchers inside class instances (known limitation)", () => {
    class Config {
      public port: unknown;
      public constructor(port: unknown) { this.port = port; }
    }
    assert.ok(!equals(new Config(new Always(1)), new Config(8080)));
    assert.ok(equals(new Config(8080), new Config(8080)));
  });

  it("terminates on cyclic structures containing matchers", () => {
    const a: Record<string, unknown> = { n: new Always(1) }; a.self = a;
    const b: Record<string, unknown> = { n: 1 }; b.self = b;
    assert.ok(equals(a, b));
  });
});

import { describe, it } from "node:test";
import assert from "node:assert";
import { AsymmetricMatcher, isAsymmetricMatcher } from "./asymmetric-matcher.ts";
import { format } from "../utils/format.ts";

class Fake extends AsymmetricMatcher {
  public asymmetricMatch(other: unknown): boolean {
    return other === "yes";
  }
  public override toString(): string {
    return "Fake matcher";
  }
}

describe("AsymmetricMatcher", () => {
  it("recognizes subclass instances", () => {
    assert.ok(isAsymmetricMatcher(new Fake()));
  });

  it("rejects plain values and objects", () => {
    assert.ok(!isAsymmetricMatcher({}));
    assert.ok(!isAsymmetricMatcher(null));
    assert.ok(!isAsymmetricMatcher(42));
    assert.ok(!isAsymmetricMatcher(() => {}));
  });

  it("rejects a branded object without asymmetricMatch", () => {
    const imposter = { $$typeof: Symbol.for("jest.asymmetricMatcher") };
    assert.ok(!isAsymmetricMatcher(imposter));
  });

  it("is asymmetricMatch-able", () => {
    assert.ok(new Fake().asymmetricMatch("yes"));
    assert.ok(!new Fake().asymmetricMatch("no"));
  });

  it("renders toString through format()", () => {
    assert.ok(format(new Fake()).includes("Fake matcher"));
  });
});

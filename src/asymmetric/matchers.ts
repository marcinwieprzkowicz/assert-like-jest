import { AsymmetricMatcher } from "./asymmetric-matcher.ts";
import { validateConstructor } from "../matchers/validate-constructor.ts";

/**
 * `expect.anything()` — matches every value except `null` and `undefined`.
 */
class Anything extends AsymmetricMatcher {
  /**
   * @param other - the value to test
   * @returns true unless other is null or undefined
   */
  public asymmetricMatch(other: unknown): boolean {
    return other !== null && other !== undefined;
  }

  /**
   * @returns the Jest-style description `Anything`
   */
  public override toString(): string {
    return "Anything";
  }
}

/**
 * `expect.any(Constructor)` — matches primitives of the constructor's type,
 * boxed instances of it, or (for other constructors) instances via
 * `instanceof`. No cross-realm fallback, matching Jest 30.5.
 */
class Any extends AsymmetricMatcher {
  private readonly sample: Function;

  /**
   * @param sample - the constructor to match values against
   */
  public constructor(sample: Function) {
    super();
    this.sample = sample;
  }

  /**
   * @param other - the value to test
   * @returns true if other satisfies the constructor
   */
  public asymmetricMatch(other: unknown): boolean {
    const { sample } = this;
    if (sample === String) {
      return typeof other === "string" || other instanceof String;
    }
    if (sample === Number) {
      return typeof other === "number" || other instanceof Number;
    }
    if (sample === BigInt) {
      return typeof other === "bigint" || other instanceof BigInt;
    }
    if (sample === Boolean) {
      return typeof other === "boolean" || other instanceof Boolean;
    }
    if (sample === Symbol) {
      return typeof other === "symbol" || other instanceof Symbol;
    }
    if (sample === Function) {
      return typeof other === "function" || other instanceof Function;
    }
    if (sample === Object) {
      return typeof other === "object";
    }
    if (sample === Array) {
      return Array.isArray(other);
    }
    return other instanceof sample;
  }

  /**
   * @returns the Jest-style description `Any<ConstructorName>`
   */
  public override toString(): string {
    return `Any<${this.sample.name}>`;
  }
}

/**
 * Creates a matcher that matches any value except `null` and `undefined`.
 *
 * @returns an asymmetric matcher rendering as `Anything`
 */
export function anything(): AsymmetricMatcher {
  return new Anything();
}

/**
 * Creates a matcher for a constructor's values (primitives, boxed instances,
 * or `instanceof` for other constructors).
 *
 * @param constructor - the class or constructor to match against
 * @returns an asymmetric matcher rendering as `Any<ConstructorName>`
 * @throws {TypeError} if constructor is not a function
 */
export function any(constructor: Function): AsymmetricMatcher {
  validateConstructor(constructor, "any");
  return new Any(constructor);
}

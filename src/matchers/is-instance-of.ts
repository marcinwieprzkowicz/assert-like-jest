/**
 * `instanceof` that re-throws V8's native "non-object prototype" error
 * (raised for arrow functions) with the matcher's own clear message.
 * Bound constructors are valid — the spec resolves them to their target.
 *
 * @param value - the value to test
 * @param klass - the class or constructor to test against
 * @returns true if value is an instance of klass
 * @throws {TypeError} if klass cannot be used with `instanceof`
 */
export function isInstanceOf(value: unknown, klass: Function): boolean {
  try {
    return value instanceof klass;
  } catch {
    throw new TypeError(
      `toBeInstanceOf() expects a class or constructor, received ${klass.name}`,
    );
  }
}

/**
 * Validates that a value can be used as the right-hand side of `instanceof`.
 *
 * @param klass - the candidate class or constructor
 * @throws {TypeError} if klass is not a function
 */
export function validateConstructor(klass: Function): void {
  if (typeof klass !== "function") {
    throw new TypeError(
      `toBeInstanceOf() expects a class or constructor, received ${String(klass)}`,
    );
  }
}

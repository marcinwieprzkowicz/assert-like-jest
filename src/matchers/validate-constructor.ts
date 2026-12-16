/**
 * Validates that a value can be used as the right-hand side of `instanceof`.
 *
 * @param klass - the candidate class or constructor
 * @param matcherName - name of the reporting matcher (e.g. `toBeInstanceOf`)
 * @throws {TypeError} if klass is not a function
 */
export function validateConstructor(klass: Function, matcherName: string): void {
  if (typeof klass !== "function") {
    throw new TypeError(
      `${matcherName}() expects a class or constructor, received ${String(klass)}`,
    );
  }
}

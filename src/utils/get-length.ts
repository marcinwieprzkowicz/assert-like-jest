/**
 * @param value - the value to check
 * @returns true if value is a string or a non-null object with a `length` property
 */
function hasLength(value: unknown): value is { length: unknown } {
  return (
    typeof value === "string" ||
    (typeof value === "object" && value !== null && "length" in value)
  );
}

/**
 * Reads the `length` of a string or array-like object.
 *
 * @param value - the value to read the length from
 * @returns the value's `length` property
 * @throws {TypeError} if value has no `length` property
 */
export function getLength(value: unknown): unknown {
  if (!hasLength(value)) {
    throw new TypeError("Expected value with .length");
  }
  return value.length;
}

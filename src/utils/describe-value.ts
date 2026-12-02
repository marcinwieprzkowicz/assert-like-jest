/**
 * Renders a value for assertion messages using its constructor name when
 * available (e.g. `Date` for `new Date()`), falling back to `String()`.
 *
 * @param value - the value to describe
 * @returns a short human-readable name for the value
 */
export function describeValue(value: unknown): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "constructor" in value &&
    typeof value.constructor === "function"
  ) {
    return value.constructor.name;
  }
  return String(value);
}

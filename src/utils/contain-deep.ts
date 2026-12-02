import assert from "node:assert";

/**
 * Checks whether a string or array contains an item.
 *
 * Strings use substring matching; arrays use deep equality.
 *
 * @param collection - a string or array to search
 * @param item - the substring or deeply compared element to look for
 * @returns true if the collection contains the item
 */
export function containsDeep(
  collection: string | unknown[],
  item: unknown,
): boolean {
  if (typeof collection === "string") {
    return collection.includes(String(item));
  }
  return collection.some((element) => {
    try {
      assert.deepStrictEqual(element, item);
      return true;
    } catch {
      return false;
    }
  });
}

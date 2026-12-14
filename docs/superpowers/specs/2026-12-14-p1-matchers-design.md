# P1 Matchers — Design

**Date:** 2026-12-14
**Scope:** Everything in the P1 section of `docs/gap-analysis.md`, shipped as four sequential PRs.
**Target API:** Jest 30.5 (`https://jestjs.io/docs/expect`)

## Intent

Close the P1 gap between this library and Jest's `expect`: two value matchers
(`toMatch`, `toMatchObject`) and six asymmetric matchers (`expect.anything`,
`expect.any`, `expect.stringContaining`, `expect.stringMatching`,
`expect.closeTo`, `expect.arrayOf`). Users should be able to migrate tests
from Jest without changing assertion code.

The four asymmetric matchers that Jest documents as "use inside `toEqual` or
`toHaveBeenCalledWith`" must work **both** nested inside deep-equality
assertions (including mock-argument checks) and as building blocks for other
matchers — that is the main reason P1 is medium-effort rather than low.

## Goals

- All eight P1 items, behavior-compatible with Jest 30.5 as documented.
- Asymmetric matchers nest: they work inside `toEqual`, `toStrictEqual`,
  `toContainEqual`, `toHaveBeenCalledWith`, `toHaveBeenLastCalledWith`,
  `toMatchObject`, and inside each other (`expect.arrayOf(expect.any(String))`).
- Zero external dependencies (only `node:test` and `node:assert`).
- TypeScript strict mode; existing matcher signatures unchanged.
- Each of the four PRs independently green: `npm test` (types + static + unit).

## Non-goals / anti-goals

- **No `.not` negations in these PRs.** `not.toMatch`, `not.toMatchObject`,
  and `expect.not.*` variants are deferred to separate follow-up PRs (agreed
  with the user).
- No P2/P3/P4 matchers (`.resolves`, `toHaveReturned*`, `objectContaining`,
  `arrayContaining`, snapshots, `expect.extend`, assertion counting).
- **No matcher nesting inside class instances, `Map` entries, or `Set`
  elements** — basic plain-object/array nesting only (user decision,
  2026-12-14). Jest supports all of those; the gap-analysis records the gap
  as a follow-up for a later occasion.
- No fix for the **pre-existing** divergence where this library's `toEqual`
  behaves like Jest's `toStrictEqual` (it does not ignore `undefined`-valued
  keys, class instances, or compare Errors by `message` only). P1 must not
  make this worse, but correcting it is separate work.
- No change to existing failure-message wording, except where a message
  necessarily changes because the comparison now routes through the new
  equality engine (noted per PR below).
- No dependency on `@jest/types` or any Jest package.

## Constraints

- Commands: `npm run build`, `npm test` (= `test:types` + `test:static` +
  `test:unit`, run in parallel), `npm run test:unit` (node `--test` with
  `--experimental-strip-types`), `npm run test:static` (eslint on `./src`).
- TypeScript 6, `isolatedModules`, `verbatimModuleSyntax`,
  `rewriteRelativeImportExtensions` — all relative imports keep `.ts`.
- ESLint `strictTypeChecked`; existing overrides apply (e.g. `Function` as a
  constructor type is allowed in `src/matchers/**`; the new `src/asymmetric/**`
  directory must be added to that override — see PR 1).
- Tests live next to the module they cover, using `describe`/`it` imported
  from `node:test`.

## Architecture

### New subsystem: `src/asymmetric/`

```
src/asymmetric/asymmetric-matcher.ts   # base class + isAsymmetricMatcher() guard
src/asymmetric/equals.ts               # equals() and matchesSubset()
src/asymmetric/matchers.ts             # anything, any, stringContaining, stringMatching, closeTo, arrayOf
src/asymmetric/*.test.ts               # tests beside each module
```

The directory exists because these modules know about matchers, so per
`AGENTS.md` they do not belong in `src/utils/`.

### 1. Asymmetric matcher base (`asymmetric-matcher.ts`)

- Abstract class `AsymmetricMatcher` with:
  - `asymmetricMatch(other: unknown): boolean` — abstract, implemented per matcher.
  - `toString(): string` — Jest-style description (`Any<String>`,
    `StringContaining "foo"`, `closeTo 0.3, 2`, `ArrayContaining [...]`),
    used by failure messages via `format()`.
  - a brand property `$$typeof = Symbol.for("jest.asymmetricMatcher")`.
- `isAsymmetricMatcher(value: unknown): value is AsymmetricMatcher` — checks
  the brand **and** that `asymmetricMatch` is a function.

**Why the Jest brand symbol:** it is Jest's documented internal protocol for
recognizing asymmetric matchers. Using it means (a) our guard also recognizes
matchers produced by a real Jest install if a user mixes libraries, and (b)
ours are recognizable by Jest's equality if the reverse ever happens. It is a
`Symbol.for` global, so it costs nothing and needs no dependency. (Design
call, not user-facing behavior.)

### 2. Equality engine (`equals.ts`)

Two exported functions:

**`equals(actual: unknown, expected: unknown): boolean`**

The asymmetric-aware replacement for `isDeepStrictEqual` in matcher code.
Algorithm:

1. If **exactly one** side is an asymmetric matcher → return
   `matcher.asymmetricMatch(other)`. Jest checks both sides, so a matcher on
   the *received* side works too (`expect({id: expect.any(Number)}).
   toEqual({id: 1})` passes). If **both** sides are matchers → fall through
   to structural comparison, as Jest does.
2. Fast path: if `isDeepStrictEqual(actual, expected)` → `true`. This keeps
   today's exact semantics for every subtree that contains no matchers,
   including cycles, `BigInt`, `Map`/`Set`/`Date`, sparse arrays, and symbol
   keys.
3. Fallback (reached only when deep-equal failed, i.e. a real difference or a
   nested matcher): if both sides are **plain arrays** (prototype
   `Array.prototype`) → same `length`, same holes (`i in a` ⇔ `i in b` per
   index), and `equals` per element. If both sides are **plain objects**
   (prototype `Object.prototype` or `null`) → same own enumerable keys
   (strings + symbols) and `equals` per value. Otherwise → `false` — this
   keeps `Date`/`RegExp`/`Map`/`Set`/class-instance comparisons on the exact
   `isDeepStrictEqual` path (the fast-path-first design makes no-matcher
   comparisons byte-for-byte identical to today regardless, but the
   plain-only guard also prevents false positives like two different `Date`s
   "matching" because neither has own enumerable keys).
4. Cycle guard: track visited `[actual, expected]` pairs in a `Set` during
   the fallback walk; a repeat visit returns `true` (the deciding mismatch,
   if any, is found elsewhere in the walk).

**Known limitation (user decision, 2026-12-14):** basic support only —
asymmetric matchers nest inside plain objects and arrays, **not** inside
class instances, `Map` entries, or `Set` elements (Jest supports all of
those). Full structural parity is deferred to a later occasion; the
gap-analysis gets a note pointing at this follow-up.

**`matchesSubset(actual: unknown, expected: unknown): boolean`**

Used only by `toMatchObject` (PR 3). Rules:

- Exactly one side is an asymmetric matcher → `matcher.asymmetricMatch(other)`
  (same both-sides rule as `equals`).
- Both arrays → same length, `matchesSubset` per element (Jest: arrays in
  `toMatchObject` must match in length; extra received elements are only
  allowed at the object-property level).
- Both **plain objects** (prototype `Object.prototype` or `null`) → every own
  enumerable key of `expected` exists in `actual` and matches via
  `matchesSubset` (extra `actual` keys allowed).
- Anything else → `equals(actual, expected)` (primitives, leaves, and
  non-plain values — `Date`, `Map`, `Set`, class instances — compare
  exactly). Jest's `subsetEquality` recurses into class instances here; under
  the basic-support decision we don't — same documented limitation.
- Validation: `received` must be an object or array, and `expected` must be
  a non-null object or array — otherwise `TypeError` (both guard clauses are
  Jest behavior).

### 3. The six helpers (`matchers.ts`)

Factory functions returning `AsymmetricMatcher` subclasses. Semantics mirror
Jest 30.5:

| Helper | Received must satisfy |
| --- | --- |
| `anything()` | `received !== null && received !== undefined` |
| `any(ctor)` | `ctor` validated as a constructor (function); `String/Number/BigInt/Boolean/Symbol/Function` → `typeof received` matches or boxed-instance check; `Object` → `typeof received === "object"`; `Array` → `Array.isArray(received)`; otherwise `received instanceof ctor`. **No cross-realm `Object.prototype.toString` fallback** — Jest 30.5 has none either, so cross-realm `expect.any(Error)` fails in both |
| `stringContaining(s)` | `typeof received === "string" && received.includes(s)` |
| `stringMatching(p)` | `typeof received === "string"`; the pattern is compiled as a **regex source** — `new RegExp(p)` when `p` is a string (so `stringMatching("a.b")` matches `"axb"`, and an invalid pattern throws `SyntaxError` at construction), plain `.test()` when `p` is a `RegExp`, with `lastIndex` reset so global regexes are stateless |
| `closeTo(n, numDigits = 2)` | `typeof received === "number" && Math.abs(received - n) < 10 ** -numDigits / 2` |
| `arrayOf(m)` | `Array.isArray(received) && received.every(el => equals(el, m))` — `m` may be a literal or another asymmetric matcher |

`any(ctor)` throws a `TypeError` for a non-function `ctor` (same guard as
`toBeInstanceOf`; `validateConstructor` gets a parameterized message so both
name the calling matcher).

### 4. Wiring into existing code

| Site | Change |
| --- | --- |
| `expect()` in `src/assertions.ts` | gains attached properties `anything`, `any`, `stringContaining`, `stringMatching`, `closeTo`, `arrayOf`. Typing: introduce an `ExpectStatic` interface (call signatures = the two existing overloads, plus the six properties typed `(...args) => AsymmetricMatcher`) and export `const expect: ExpectStatic = Object.assign(implementation, { … })`. Existing call-site typing is unchanged. |
| `toEqual` / `toStrictEqual` in `build-value-matchers.ts` | compare via `equals()` instead of `isDeepStrictEqual` / `assert.deepStrictEqual`. Failure messages keep their current wording (for `toStrictEqual` the message becomes an explicit custom one instead of `assert`'s generated text — cosmetic, same comparison when no matchers are present). |
| `toContainEqual` in `build-value-matchers.ts` (and `not.toContainEqual` is **out of scope**, but the shared helper it calls, `containsDeep`, switches to `equals()` so the positive matcher supports matchers; negation behavior is unchanged for literal items) | element comparison via `equals()`; the string-substring branch is untouched. |
| `toHaveBeenCalledWith` / `toHaveBeenLastCalledWith` in `mocks.ts` | replace the per-arg `assert.deepStrictEqual` try/catch with `equals(arg, expected)`. **Message exception:** `toHaveBeenLastCalledWith` currently surfaces `assert.deepStrictEqual`'s generated diff text; it gets this library's plain assert-style wording instead (same as `toHaveBeenCalledWith`'s). |
| `toMatchObject` (PR 3) | new matcher in `build-value-matchers.ts` using `matchesSubset`; `TypeError` if received is not an object/array. |
| `toMatch` (PR 2) | new matcher; `TypeError` if received is not a string. |
| ESLint config | add `src/asymmetric/**` to the `no-unsafe-function-type` override (it mirrors `src/matchers/**`). |
| `AGENTS.md` architecture table | add the three new modules when they land (PR 1). |

### 5. Type additions (`src/types.ts`)

- `ValueMatchersBase` gains `toMatch(pattern: string | RegExp): void` (PR 2)
  and `toMatchObject(expected: object | unknown[]): void` (PR 3).
- `NegatedValueMatchers` is **not** extended (negations deferred).
- `ExpectStatic` interface (location: `src/assertions.ts` next to `expect`,
  re-exported if useful for consumers).

## PR breakdown

Each PR: implementation + tests beside modules + README table rows + gap-analysis
status update + green `npm test`. PRs are sequential (each builds on the last).

### PR 1 — Asymmetric matcher engine + `anything()` + `any()`

- `src/asymmetric/asymmetric-matcher.ts`, `equals.ts`, `matchers.ts`
  (only `anything` and `any` helpers in this PR).
- `expect` becomes `ExpectStatic` with `anything`/`any` attached.
- Route `toEqual`, `toStrictEqual`, `toContainEqual`, `toHaveBeenCalledWith`,
  `toHaveBeenLastCalledWith` through `equals()`.
- `validateConstructor` parameterized message.
- Tests: nested `expect.any`/`anything` in `toEqual`, in mock-arg checks, in
  `toContainEqual`; `any()` typeof/instanceof/validation cases; regression
  tests proving no-matcher comparisons behave exactly as before (BigInt,
  cycles, sparse arrays, symbol keys, `Map`/`Set`/`Date`).
- Docs: README (new "Asymmetric Matchers" section), AGENTS.md architecture,
  gap-analysis status **plus the known-limitation note** (no nesting inside
  class instances / `Map` / `Set`, deferred follow-up).

### PR 2 — `toMatch()` + `stringContaining()` + `stringMatching()`

- `toMatch` value matcher (string/RegExp, `TypeError` on non-string received).
- The two string helpers in `matchers.ts`.
- Tests: substring and regex cases, non-string `TypeError`, helpers nested in
  `toEqual`/`toHaveBeenCalledWith`, regex statelessness (global regex used
  twice), `stringMatching` with string pattern.
- Docs: README rows, gap-analysis status.

### PR 3 — `toMatchObject()` + `closeTo()`

- `matchesSubset` in `equals.ts` + `toMatchObject` matcher (object and array
  forms, nested subset recursion, asymmetric values inside expected object,
  `TypeError` on non-object received).
- `closeTo` helper (default 2 digits, Jest's `10 ** -d / 2` criterion).
- Tests: subset vs exact (`toEqual`), extra received keys allowed, array
  length equality, nested objects, asymmetric values inside `toMatchObject`,
  `closeTo` inside object comparison, digit defaults.
- Docs: README rows, gap-analysis status.

### PR 4 — `arrayOf()`

- `arrayOf` helper in `matchers.ts`.
- Tests: all-match / one-mismatch, literal and asymmetric element matchers,
  non-array received, nesting (`arrayOf(stringContaining(...))`),
  `expect.not.arrayOf` is out of scope.
- Docs: README rows, gap-analysis status (P1 section fully ✅).

## Open questions for the user

None — the split, negation deferral, and nesting depth (basic support with a
gap-analysis note) were all confirmed in conversation.

## Calls made during design (for review)

1. **Brand symbol** — `Symbol.for("jest.asymmetricMatcher")` for interop
   recognition rather than a private symbol or `instanceof` alone.
2. **Fast-path equality** — `equals()` delegates to `isDeepStrictEqual`
   first and only walks when it fails, so no-matcher comparisons keep
   byte-for-byte current semantics with zero regression risk; the fallback
   walk is restricted to plain objects/arrays so non-plain types (`Date`,
   `RegExp`, `Map`, class instances) can never false-positive.
3. **Both-sides matcher check** — a matcher on the received side is honored
   (Jest 30.5's `eq` does this; the first draft of this doc wrongly claimed
   otherwise).
4. **`stringMatching` string patterns are regex sources** (`new RegExp(p)`),
   not literal substrings — Jest semantics, including `SyntaxError` on
   invalid patterns at construction.
5. **`any()` has no cross-realm fallback** — the first draft attributed one
   to Jest; Jest 30.5 doesn't have it, so we don't either.
6. **`toStrictEqual` message** — becomes an explicit custom message (same
   comparison, cosmetic message change).
7. **`toHaveBeenLastCalledWith` message** — loses `assert.deepStrictEqual`'s
   generated diff; gets this library's plain assert-style wording.
8. **`containsDeep`** switches to `equals()` — this also affects the
   *negated* `not.toContainEqual` for matcher items (it would start
   recognizing matchers); negation of the new matchers itself stays
   deferred.
9. **`matchesSubset` validation** — `TypeError` when either `received` or
   `expected` is not an object/array (Jest behavior).
10. **Error-message style** stays this library's existing style (assert-style
    wording), not Jest's `Expected: … Received: …` format.

# AGENTS.md — assert-like-jest

## Project summary

A Jest-compatible test matcher library using **only** Node.js native modules
(`node:test`, `node:assert`). No external dependencies. TypeScript 6, strict mode.

## Commands (exact)

```bash
npm run build          # clean + compile (the full release pipeline)
npm test               # types + static + unit (parallel)
npm run test:unit      # node --test --experimental-strip-types 'src/**/*.test.ts'
npm run test:types     # tsc --noEmit
npm run test:static    # eslint ./src
```

`npm test` runs all three in parallel — they should all pass independently.

## Architecture

```
src/assertions.ts                    # exports: expect() (an ExpectStatic object) and mocked()
src/asymmetric/asymmetric-matcher.ts # AsymmetricMatcher base class + isAsymmetricMatcher() $$typeof brand guard
src/asymmetric/equals.ts             # equals(): Jest-compatible equality that gives asymmetric matchers their say
src/asymmetric/matchers.ts           # expect.anything() and expect.any() helpers
src/matchers/build-value-matchers.ts # value matchers (toBe … + P0) and the `.not` they expose
src/matchers/build-not-matchers.ts   # negated matchers reachable via expect(value).not
src/matchers/mocks.ts                # mock matchers: toHaveBeenCalled, toHaveBeenCalledTimes, toHaveBeenCalledWith, toHaveBeenLastCalledWith, lastCall, not
src/matchers/is-instance-of.ts       # instanceof, rethrowing V8's arrow-function error clearly
src/matchers/validate-constructor.ts # rejects a non-function right-hand side of instanceof
src/is-mock-function.ts              # runtime type guard for Node.js mock.fn() output
src/types.ts                         # shared type aliases (UnknownFunction, LooseMockFunction, etc.)
src/utils/is-function.ts             # tag-based function check (rejects function-like imposters)
src/utils/describe-value.ts          # renders a value's constructor name for messages
src/utils/contain-deep.ts            # deep containment used by toContainEqual
src/utils/get-length.ts              # reads .length for toHaveLength
src/utils/format.ts                  # util.inspect failure messages (never throws on BigInt or cycles)
```

- `expect(value)` is typed with overloads: `Mock<F>` → `MockMatchers<F> & ValueMatchers`, everything else → `MockMatchers<LooseMockFunction> & ValueMatchers` — a unified Jest-style surface where every input gets both matcher sets; mock matchers throw a clear `TypeError` when called on a non-mock. `expect` itself is an `ExpectStatic` object — the callable plus attached asymmetric helpers (`expect.anything()`, `expect.any()`).
- `isMockFunction()` checks the runtime `mock.calls` array — matchers throw `TypeError` if the guard fails rather than silently crashing. The check reads `fn.mock` via property access (not the `in` operator): current Node.js serves `mock` through an exotic `[[Get]]` that `in` cannot see.
- `.not` support is partial: P0 value matchers (`toBeNull`, `toBeDefined`, `toBeUndefined`, `toHaveLength`, `toContainEqual`, `toBeInstanceOf`) and `toHaveBeenCalled()` support negation. `toBe`, `toEqual`, `toStrictEqual`, and `toThrow` do not yet.
- **Where helpers go:** `src/utils/` when they know nothing about matchers; `src/matchers/` when an error message names one (e.g. `toBeInstanceOf() expects…`). Tests sit next to the module they cover: `build-value-matchers.test.ts`, `build-not-matchers.test.ts`, `assertions.test.ts`.

## Conventions & gotchas

- **No external deps** — only `node:test` and `node:assert` are allowed.
- **TypeScript 6.0** with `isolatedModules`, `verbatimModuleSyntax`, `rewriteRelativeImportExtensions: true`. All relative imports must keep `.ts` extension.
- **ESLint 10** uses `strictTypeChecked` from `typescript-eslint` with these overrides:
  - `@typescript-eslint/no-explicit-any` → `warn` (not error)
  - `@typescript-eslint/no-use-before-define` → `functions: false` (forward refs are common)
  - `@typescript-eslint/no-floating-promises` → `off` (matchers are sync)
  - `@typescript-eslint/no-unsafe-function-type` → `off` in the files/directories that type constructors idiomatically: `src/types.ts`, `src/assertions.ts`, `src/matchers/**/*.ts`, `src/asymmetric/**/*.ts` (`Function` as a constructor type; scoped by files/directories so splitting a matcher file does not re-enable it)
  - `args: "after-used"` with `argsIgnorePattern: "^_"` (unused trailing params OK; underscore-prefixed params skipped)
- Test files use Node's native test runner with `describe`/`it` — both must be imported from `node:test` (they are not globals).
- Output goes to `dist/` (in `.gitignore`); the package exports `dist/assertions.js` and `dist/assertions.d.ts`.

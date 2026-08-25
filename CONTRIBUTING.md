# Contributing

The repo enforces its standards mechanically at three layers. If all three are
green, the change is acceptable; if any is red, it does not land.

| Layer | When | What runs |
| --- | --- | --- |
| `.githooks/pre-commit` | `git commit` | size + secret guard, `oxlint`, `tsc -b` (strict) |
| `.githooks/commit-msg` | `git commit` | Conventional Commits format |
| `.github/workflows/ci.yml` | push / PR | `npm ci`, `oxlint`, strict production build |

The hooks activate automatically: `npm install` runs the `prepare` script,
which points `core.hooksPath` at `.githooks/`. Do not commit with
`--no-verify`; a change that needs to skip the gates needs a conversation, not
a flag.

## Commits

[Conventional Commits](https://www.conventionalcommits.org):

```
<type>(<scope>): <imperative summary, ≤72 chars, no trailing period>

<optional body, wrapped at 72, separated by a blank line —
explains why, not what>
```

Allowed types: `feat` `fix` `docs` `style` `refactor` `perf` `test` `build`
`ci` `chore` `revert`.

One logical change per commit. If the message needs the word "and", it is
usually two commits.

## Branches and stacks

- Branch names: `<type>/<kebab-case-topic>`, e.g. `feat/lab-results`,
  `chore/ts-strict`. Never commit directly to `main`.
- Independent changes get independent branches off `main`. Dependent changes
  are **stacked**: each branch is based on the one below it, and each PR's
  base is the branch beneath it, so every PR shows only its own diff.
- Merge a stack bottom-up, retargeting the next PR to `main` as its parent
  merges.

## Code

- TypeScript `strict` is on and stays on. Fix the type error; do not
  cast it away — `any` and non-null `!` need a comment justifying them.
- `npm run lint` and `npm run build` must pass locally before pushing;
  the hooks run them for you at commit time.
- No files over 500 KB and no credentials in the tree — the pre-commit hook
  blocks both.
- Domain types live in `src/types`, persistence in `src/services/noteStore.tsx`,
  the structuring engine in `src/services/journalEngine.ts` — see the README's
  Structure section before adding a new top-level directory.

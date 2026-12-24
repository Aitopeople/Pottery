# Adopting, updating and recovering

For `pottery` P12.

## Into an existing app

- Run `pottery init --preflight` with its config or `--system`. Look for width collisions and theme resets before importing CSS.
- When `src/lib` is taken, set a separate `components.libDir` such as `src/pottery/lib` with the project's `@/` alias, and check the generated imports.
- Keep install, theme, dependency and skill changes in separate steps, and check the last one again after an interruption.
- Compare the same data at the same panel width before and after: computed widths, the active tab, click targets under a sticky header.

## Updating a part

1. `pottery add <name> --dry-run` shows the files and dependencies it would change. Preview every part that shares a dependency together.
2. Check that modules held back still give the exports and props new callers use, copies made with `--as` included. Compare the spec, the project's file and its uses, then typecheck.
3. Keep project changes, and report held items separately. Never overwrite in bulk to fix a mismatch.
4. Bind an agreed plan with `pottery add <name> --expect <revision>`, and stop if the inputs change.

## Recovering

Read `pottery recovery --json` before proposing a restore, and let the user decide. Compare project files and the lock before and after. A restore of installed files does not revert package dependencies: say so.

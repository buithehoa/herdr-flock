# herdr-flock

Personal mods, themes, and keybindings for Herdr, structured as a GNU Stow package under `herdr/`.

## Reference Docs

- Always use `~/.config/herdr-app/AGENTS.md` and `~/.config/herdr-app/AGENTS.local.md` as reference for Herdr internals, layout/mod rules, and app behavior.
- Treat `~/.config/herdr-app/herdr.d.ts` and `~/.config/herdr-app/gpui-kit.d.ts` as the source of truth for API signatures.

## Structure

- `herdr/mods/<name>/` — custom mods (`main.js`, `mod.json`, optional assets)
- `herdr/themes/<name>.json` — custom themes
- `herdr/keys.json` — custom keybindings

## Conventions

- **Never commit local paths or machine-specific info** in any file in this repo. Use `~/` or relative paths in docs.
- **Keep generated files untracked** (`gpui-kit.d.ts`, `jsconfig.json`, `*.d.ts`).
- **New/renamed/deleted files:** Run `stow -R -d <repo-dir> -t ~/.config/herdr-app herdr` after adding, renaming, or removing mod folders, themes, or config files. Edits inside already-linked files hot-reload automatically.
- **Verify mods:** Run `herdr-app check ~/.config/herdr-app/mods/<name>` after changing a mod and before finishing.

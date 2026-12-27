# herdr-flock

Personal mods and themes for [Herdr](https://herdr.dev), structured for GNU Stow.

## Structure

```text
herdr/
├── mods/
│   └── theme-picker/
└── themes/
    ├── alien-blood.json
    ├── aurora.json
    ├── calamity.json
    └── ciapre.json
```

## Linking with GNU Stow

Install GNU Stow if you haven't already, then run:

```bash
stow -d /home/hoa/Projects/Incubator/herdr-flock -t ~/.config/herdr-app herdr
```

After adding, renaming, or removing mods/themes inside `herdr/`, restow with:

```bash
stow -R -d /home/hoa/Projects/Incubator/herdr-flock -t ~/.config/herdr-app herdr
```

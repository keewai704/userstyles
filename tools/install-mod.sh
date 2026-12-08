#!/usr/bin/env bash
# usage: tools/install-mod.sh <mod> [profile dir]
set -e
R="$(cd "$(dirname "$0")/.." && pwd)/mods/$1"
P="${2:-$HOME/.config/zen/qpmgf4mu.Default Profile}"
D="$P/chrome/sine-mods"
[ -n "$1" ] && [ -f "$R/theme.json" ] && [ -d "$D" ]
rm -rf "$D/$1"; cp -r "$R" "$D/$1"
python3 -I - "$D/mods.json" "$R/theme.json" <<'PY'
import json, os, sys
mods_path, theme_path = sys.argv[1], sys.argv[2]
mods = json.load(open(mods_path)); theme = json.load(open(theme_path))
entry = dict(theme, enabled=mods.get(theme["id"], {}).get("enabled", True), **{"no-updates": True})
mods[theme["id"]] = entry
tmp = mods_path + ".tmp"
json.dump(mods, open(tmp, "w"), indent=2); os.replace(tmp, mods_path)
PY

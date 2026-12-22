#!/usr/bin/env bash
# Installs Meadow into Herdr's folder by copying the repo's layout, theme and
# mods there, or removes them again.
#
#   ./install.sh [--force] [APP_HOME]              install or update
#   ./install.sh --uninstall [--force] [APP_HOME]  remove what was installed
#
# APP_HOME defaults to $HERDR_APP_HOME, else ~/.config/herdr-app.
#
# Copies, not symlinks: Herdr loads a symlinked mod folder but does not
# hot-reload it when its files change, and it writes its type files
# (gpui-kit.d.ts, jsconfig.json) into the link's target.
#
# What was installed is recorded in APP_HOME/.herdr-meadow-manifest (one
# "checksum size path" line per file). A file that exists but differs from
# both the repo and the manifest (edited after install, or someone else's)
# is never overwritten or removed without --force.
set -euo pipefail

usage() {
  sed -n '5,6p' "$0" | sed 's/^# *//' >&2
  exit 2
}

uninstall=0
force=0
home=""
while [ $# -gt 0 ]; do
  case "$1" in
    --uninstall) uninstall=1 ;;
    --force) force=1 ;;
    -h | --help) usage ;;
    -*) usage ;;
    *) [ -z "$home" ] || usage; home="$1" ;;
  esac
  shift
done
home="${home:-${HERDR_APP_HOME:-$HOME/.config/herdr-app}}"
repo="$(cd "$(dirname "$0")" && pwd -P)"
manifest="$home/.herdr-meadow-manifest"

if [ ! -d "$home" ]; then
  echo "No Herdr folder at $home (start Herdr once, or pass the folder)." >&2
  exit 1
fi

sum() { cksum <"$1" | awk '{print $1" "$2}'; }

# Repo-relative paths of everything that goes into APP_HOME, in install order.
# mod.json files first: Herdr places a mod by its mod.json the first time it
# sees the folder ("place": "none" keeps it out of the shown layout). Then the
# mods, then themes, then layouts last, so Herdr finds every mod and theme the
# layout names once the layout lands.
repo_files() {
  (
    cd "$repo"
    local all
    # Git mode only when the repo is its own checkout, not a copy inside
    # another one. Tracked files deleted on disk are skipped.
    if [ "$(git -C "$repo" rev-parse --show-toplevel 2>/dev/null)" = "$repo" ]; then
      all="$(git -C "$repo" ls-files -- mods layouts themes)"
    else
      all="$(find mods layouts themes -type f)"
    fi
    all="$(printf '%s\n' "$all" | while IFS= read -r f; do if [ -f "$f" ]; then printf '%s\n' "$f"; fi; done)"
    printf '%s\n' "$all" | grep '^mods/.*/mod\.json$' | LC_ALL=C sort
    printf '%s\n' "$all" | grep '^mods/' | grep -v '/mod\.json$' | grep -v -e '/gpui-kit\.d\.ts$' -e '/jsconfig\.json$' \
      -e '\.pyc$' -e '/__pycache__/' -e '/art-src/.*\.png$' | LC_ALL=C sort
    printf '%s\n' "$all" | grep -E '^themes/[^/]*\.json$' | LC_ALL=C sort
    printf '%s\n' "$all" | grep -E '^layouts/[^/]*\.(svg|json)$' | LC_ALL=C sort
  )
}

recorded() {
  [ -f "$manifest" ] || return 0
  awk -v p="$1" '$3 == p { print $1" "$2 }' "$manifest"
}

# Removes now-empty folders from a removed file's folder up to mods/.
prune_dirs() {
  local dir
  dir="$(dirname "$1")"
  while [ "$dir" != "." ] && [ "$dir" != "mods" ] && [ "$dir" != "layouts" ] && [ "$dir" != "themes" ]; do
    if [ "$(dirname "$dir")" = "mods" ]; then
      # A mod folder: Herdr's type files alone don't keep it.
      if [ -z "$(find "$home/$dir" -mindepth 1 -maxdepth 1 ! -name gpui-kit.d.ts ! -name jsconfig.json)" ]; then
        rm -f "$home/$dir/gpui-kit.d.ts" "$home/$dir/jsconfig.json"
      fi
    fi
    rmdir "$home/$dir" 2>/dev/null || return 0
    dir="$(dirname "$dir")"
  done
}

if [ "$uninstall" = 1 ]; then
  if [ ! -f "$manifest" ]; then
    echo "Nothing to uninstall: no $manifest."
    exit 0
  fi
  kept=0
  while read -r crc size rel; do
    dest="$home/$rel"
    [ -e "$dest" ] || continue
    if [ "$force" = 0 ] && [ "$(sum "$dest")" != "$crc $size" ]; then
      echo "kept (edited since install): $rel"
      kept=$((kept + 1))
      continue
    fi
    rm -f "$dest"
    echo "removed $rel"
    prune_dirs "$rel"
  done <"$manifest"
  if [ "$kept" -gt 0 ]; then
    echo "$kept edited file(s) kept; run again with --force to remove them too." >&2
    exit 1
  fi
  rm -f "$manifest"
  echo "Meadow uninstalled from $home."
  exit 0
fi

files="$(repo_files)"

# Never take over a name Herdr ships: it would replace or move our copy.
if [ -f "$home/installed.json" ]; then
  for mod in $(printf '%s\n' "$files" | awk -F/ '$1 == "mods" { print $2 }' | uniq); do
    if grep -q "\"$mod\"[[:space:]]*:" "$home/installed.json"; then
      echo "Herdr ships a mod named $mod; not installing over it." >&2
      exit 1
    fi
  done
fi

blocked=""
for rel in $files; do
  dest="$home/$rel"
  [ -e "$dest" ] || continue
  cmp -s "$repo/$rel" "$dest" && continue
  [ "$(recorded "$rel")" = "$(sum "$dest")" ] && continue
  blocked="$blocked  $rel"$'\n'
done
if [ -n "$blocked" ] && [ "$force" = 0 ]; then
  printf 'These files exist and differ from both this repo and the last install:\n%s' "$blocked" >&2
  echo "Back them up or merge them, then run again with --force to replace them." >&2
  exit 1
fi

changed=0
for rel in $files; do
  dest="$home/$rel"
  cmp -s "$repo/$rel" "$dest" 2>/dev/null && continue
  if [ -e "$dest" ]; then echo "updated $rel"; else echo "added $rel"; fi
  mkdir -p "$(dirname "$dest")"
  cp "$repo/$rel" "$dest"
  changed=$((changed + 1))
done

# Files an earlier install put there that this version no longer has.
if [ -f "$manifest" ]; then
  while read -r crc size rel; do
    # Not a pipe: grep -q stops at its match, and under pipefail the writer it
    # cuts off would make a listed file look gone.
    grep -q -x -F -- "$rel" <<<"$files" && continue
    dest="$home/$rel"
    [ -e "$dest" ] || continue
    if [ "$force" = 0 ] && [ "$(sum "$dest")" != "$crc $size" ]; then
      echo "kept (edited, no longer in Meadow): $rel"
      continue
    fi
    rm -f "$dest"
    echo "removed $rel"
    prune_dirs "$rel"
    changed=$((changed + 1))
  done <"$manifest"
fi

new_manifest="$(for rel in $files; do echo "$(sum "$repo/$rel") $rel"; done)"
if [ ! -f "$manifest" ] || [ "$new_manifest" != "$(cat "$manifest")" ]; then
  printf '%s\n' "$new_manifest" >"$manifest"
fi

if [ "$changed" = 0 ]; then
  echo "Meadow is up to date in $home."
else
  echo "Meadow installed in $home ($changed file(s) changed)."
fi
if [ ! -f "$home/pasture.json" ]; then
  echo "Weather is off until you add $home/pasture.json (see README)."
fi

#!/usr/bin/env bash
# After a Herdr update, brings Herdr's changes to the shipped mods into the
# Meadow clones of them.
#
#   scripts/upstream-merge.sh [APP_HOME]
#
# APP_HOME (default $HERDR_APP_HOME, else ~/.config/herdr-app) holds the
# shipped mods of the Herdr now installed. Each mod in mods/ whose mod.json
# has "cloned_from" is merged three ways, file by file, with `git merge-file`:
# the clone (ours), upstream/<shipped name>/ (the version it was cloned from,
# the base) and APP_HOME/mods/<shipped name>/ (theirs). Like `mod.clone`, the
# shipped files' own `mods/<name>/` paths and `mod: "<name>"` overlay names
# are rewritten to the clone's name before merging.
#
# Merged files and conflict markers are written into mods/ and the snapshots
# in upstream/ are replaced by the new shipped files, so review the result with
# `git diff`, fix any conflicts, test, then commit. To undo everything:
# `git checkout -- mods upstream && git clean -fd -- mods upstream`.
#
# Exit status: 0 no changes or merged cleanly, 1 conflicts, 2 cannot run.
set -euo pipefail

repo="$(cd "$(dirname "$0")/.." && pwd)"
[ $# -le 1 ] || { sed -n '5p' "$0" | sed 's/^# *//' >&2; exit 2; }
home="${1:-${HERDR_APP_HOME:-$HOME/.config/herdr-app}}"
version="$(herdr-app --version 2>/dev/null | awk '{print $2}' || true)"

fail() { echo "$*" >&2; exit 2; }
[ -d "$home/mods" ] || fail "No shipped mods at $home/mods."
command -v git >/dev/null || fail "git is needed for git merge-file."
if git -C "$repo" rev-parse --git-dir >/dev/null 2>&1 &&
  [ -n "$(git -C "$repo" status --porcelain -- mods upstream)" ]; then
  fail "mods/ or upstream/ has uncommitted changes; commit or stash them first."
fi

# The shipped name a clone records in mod.json ("cloned_from": {"name": ...}).
cloned_from() {
  tr -d '\n' <"$1" | sed -n 's/.*"cloned_from"[[:space:]]*:[[:space:]]*{[^}]*"name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p'
}

# A shipped file as the clone would have it.
rewrite() { # file shipped-name clone-name
  sed -e "s#mods/$2/#mods/$3/#g" -e "s#mod: \"$2\"#mod: \"$3\"#g" "$1"
}

# A mod folder's own files, relative to it, without Herdr's type files.
mod_files() {
  (cd "$1" && find . -type f ! -name gpui-kit.d.ts ! -name jsconfig.json | sed 's#^\./##')
}

base_version="$(cat "$repo/upstream/VERSION" 2>/dev/null || echo snapshot)"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

changed=0
conflicts=0
for json in "$repo"/mods/*/mod.json; do
  clone="$(basename "$(dirname "$json")")"
  name="$(cloned_from "$json")"
  [ -n "$name" ] || continue
  base_dir="$repo/upstream/$name"
  new_dir="$home/mods/$name"
  [ -d "$base_dir" ] || fail "$clone: no snapshot upstream/$name/."
  if [ ! -d "$new_dir" ]; then
    echo "$clone: Herdr no longer ships $name; nothing to merge."
    continue
  fi

  report=""
  files="$( (mod_files "$base_dir"; mod_files "$new_dir") | LC_ALL=C sort -u)"
  for f in $files; do
    ours="$repo/mods/$clone/$f"
    base="$tmp/base"
    theirs="$tmp/theirs"
    if [ -f "$base_dir/$f" ]; then rewrite "$base_dir/$f" "$name" "$clone" >"$base"; else : >"$base"; fi
    if [ -f "$new_dir/$f" ]; then
      rewrite "$new_dir/$f" "$name" "$clone" >"$theirs"
    elif [ ! -f "$ours" ]; then
      continue
    elif cmp -s "$base" "$ours"; then
      rm -f "$ours"
      report="$report  removed upstream, removed: $f"$'\n'
      continue
    else
      report="$report  CONFLICT, removed upstream but changed here (kept): $f"$'\n'
      conflicts=$((conflicts + 1))
      continue
    fi
    cmp -s "$base" "$theirs" && continue
    if [ ! -f "$ours" ]; then
      if [ -f "$base_dir/$f" ]; then
        report="$report  CONFLICT, changed upstream but removed here: $f"$'\n'
        conflicts=$((conflicts + 1))
      else
        mkdir -p "$(dirname "$ours")"
        cp "$theirs" "$ours"
        report="$report  added upstream, added: $f"$'\n'
      fi
      continue
    fi
    n=0
    git merge-file -L "meadow ($clone)" -L "herdr $base_version" -L "herdr ${version:-now}" \
      "$ours" "$base" "$theirs" || n=$?
    if [ "$n" -eq 0 ]; then
      report="$report  merged: $f"$'\n'
    elif [ "$n" -gt 0 ] && [ "$n" -lt 128 ]; then
      report="$report  CONFLICT ($n): $f"$'\n'
      conflicts=$((conflicts + n))
    else
      fail "$clone: git merge-file failed on $f."
    fi
  done

  if [ -z "$report" ]; then
    echo "$clone ($name): no upstream changes"
  else
    echo "$clone ($name):"
    printf '%s' "$report"
    changed=$((changed + 1))
    rm -rf "$base_dir"
    mkdir -p "$base_dir"
    mod_files "$new_dir" | while read -r f; do
      mkdir -p "$(dirname "$base_dir/$f")"
      cp "$new_dir/$f" "$base_dir/$f"
    done
  fi
done

if [ "$changed" -gt 0 ] && [ -n "$version" ]; then
  echo "$version" >"$repo/upstream/VERSION"
fi
if [ "$conflicts" -gt 0 ]; then
  echo "$conflicts conflict(s): fix the <<<<<<< markers in mods/, then test and commit."
  exit 1
elif [ "$changed" -gt 0 ]; then
  echo "Merged cleanly. Review with git diff, run herdr-app check on each clone, then commit."
else
  echo "No upstream changes since $(cat "$repo/upstream/VERSION" 2>/dev/null || echo 'the snapshot')."
fi

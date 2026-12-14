// The Files panel's tree rules, as plain code with no Herdr imports, so
// `node scripts/files-check.js` runs the rules the panel runs: the arguments
// of the place's `git status`, reading its output into change marks and the
// paths Git ignores, and which rows the tree shows, in what order, and which
// of them are dimmed (ignored, or inside an ignored folder).
//
//   marks    { [repo-relative path]: "A" | "U" | "D" | "M" }
//   ignored  Set of repo-relative paths ignored as a whole, no trailing "/"
//   entries  a listing: Map<folder path ("" for the top), { name, dir }[]>
//   folders  Set of the open folder paths

/** The arguments of the place's `git status`. */
export const STATUS_ARGS = ["--no-optional-locks", "-c", "core.fsmonitor=false", "status", "--porcelain=v1", "-z", "--no-renames", "--untracked-files=all", "--ignored=matching"];

/**
 * Reads the scan's output: { marks, ignored }. marks: { [repo-relative path]: "A"|"U"|"D"|"M" },
 * at most `total` of them, counting only entries that are not ignored; ignored: Set of the
 * repo-relative paths ignored as a whole — each path Git ignores, a folder's trailing "/"
 * removed, and each folder whose own `.gitignore` Git ignores — not capped.
 */
export function readStatus(stdout, total) {
  const marks = {}, ignored = new Set();
  let n = 0;
  for (const entry of stdout.split("\0")) {
    if (!entry) continue;
    const xy = entry.slice(0, 2), path = entry.slice(3);
    if (xy === "!!") {
      if (path.endsWith("/")) ignored.add(path.slice(0, -1));
      else {
        ignored.add(path);
        // A folder whose own .gitignore Git ignores (the `*` of .venv, .pytest_cache,
        // .mypy_cache, .ruff_cache) is ignored as a whole.
        if (path.endsWith("/.gitignore")) ignored.add(path.slice(0, -"/.gitignore".length));
      }
    } else if (n < total) {
      n++;
      marks[path] = xy === "??" || xy.includes("A") ? "A" : xy.includes("U") ? "U" : xy.includes("D") ? "D" : "M";
    }
  }
  return { marks, ignored };
}

/**
 * Calls visit(path, entry, depth, open, dim) for each row the tree shows, in order: the
 * listing's entries of each folder as listed, an open folder's entries right after it, at
 * most `total` rows and 41 levels deep. dim: the path is in `ignored` or inside a folder
 * that is.
 */
export function walkTree(entries, folders, ignored, total, visit) {
  let n = 0;
  const walk = (prefix, depth, dimmed) => {
    if (n >= total || depth > 40) return;
    for (const entry of entries.get(prefix) ?? []) {
      if (n >= total) break;
      const path = prefix ? `${prefix}/${entry.name}` : entry.name, open = folders.has(path);
      const dim = dimmed || ignored.has(path);
      n++; visit(path, entry, depth, open, dim);
      if (entry.dir && open) walk(path, depth + 1, dim);
    }
  };
  walk("", 0, false);
}

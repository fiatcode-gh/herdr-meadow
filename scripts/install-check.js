// Checks what `install.sh` does with files an earlier install put there: one
// still in Meadow is never removed, one Meadow no longer has is removed unless
// it was edited since. Runs a copy of the script on made-up files in a
// temporary folder; Herdr's own folder is not touched.
//
// The file list is longer than a pipe holds (64 KB on Linux) on purpose: a
// reader that stops at its first match then always leaves the writer on a
// closed pipe, which `pipefail` turns into "not in the list". With Meadow's
// real, shorter list that happened only once in a while.
//
// Run: node scripts/install-check.js   (exit 0 and PASS when every check holds)

import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const failures = [];
const expect = (what, got, want) => {
  if (got !== want) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};

const tmp = mkdtempSync(join(tmpdir(), "meadow-install-"));
try {
  const repo = join(tmp, "repo");
  const home = join(tmp, "home");
  const put = (root, rel, text) => {
    mkdirSync(dirname(join(root, rel)), { recursive: true });
    writeFileSync(join(root, rel), text);
  };
  const install = (...args) => {
    const r = spawnSync("bash", [join(repo, "install.sh"), ...args, home], { encoding: "utf8" });
    expect(`install.sh ${args.join(" ")} exit code (${r.stderr.trim()})`, r.status, 0);
    return r.stdout.split("\n").filter((line) => line.startsWith("removed ")).length;
  };

  mkdirSync(home);
  mkdirSync(repo);
  copyFileSync(fileURLToPath(new URL("../install.sh", import.meta.url)), join(repo, "install.sh"));
  const folder = ["a", "b", "c"].map((c) => c.repeat(200)).join("/");
  const kept = ["mods/one/mod.json", "layouts/one.json", "themes/one.json"];
  for (let i = 0; i < 300; i++) kept.push(`mods/one/${folder}/${i}.js`);
  for (const rel of [...kept, "mods/one/dropped.js", "mods/one/edited.js"]) put(repo, rel, rel);
  expect("list longer than a pipe holds", kept.join("\n").length > 2 * 65536, true);

  expect("first install removes", install(), 0);
  expect("same files again removes", install(), 0);
  expect("files gone after the second install", kept.filter((rel) => !existsSync(join(home, rel))).length, 0);

  rmSync(join(repo, "mods/one/dropped.js"));
  rmSync(join(repo, "mods/one/edited.js"));
  put(home, "mods/one/edited.js", "edited");
  expect("a dropped file: removes", install(), 1);
  expect("the dropped file is there", existsSync(join(home, "mods/one/dropped.js")), false);
  expect("the edited dropped file is there", existsSync(join(home, "mods/one/edited.js")), true);
  expect("files gone after the third install", kept.filter((rel) => !existsSync(join(home, rel))).length, 0);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

if (failures.length) {
  console.log(`FAIL ${failures.length}`);
  for (const f of failures) console.log(`  ${f}`);
  process.exit(1);
}
console.log("PASS");

// Checks which picture a notification gets (`mods/meadow-toast/creature.js`):
// an agent's notification shows its pasture creature, in the pose the strip
// shows for its state, and every such picture exists; any other notification,
// or an agent with no creature yet, keeps the toast's usual icon.
// The desktop draws an SVG icon at the size written in the file and then
// scales that image up smoothly (seen on KDE Plasma), so each picture must
// declare a size at least as large as a notification icon (SHARP) to stay crisp.
//
// Run: node scripts/toast-check.js   (exit 0 and PASS when every check holds)

import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { creatureArt } from "../mods/meadow-toast/creature.js";

const SHARP = 128;
const root = fileURLToPath(new URL("..", import.meta.url));
const focus = (terminal) => ({ name: "agent.focus", args: { terminal } });
const agent = (address, status) => ({ address, status });
const failures = [];
const expect = (what, got, want) => {
  if (got !== want) failures.push(`${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
};

const species = { t1: "puff", t2: "wisp" };
const list = [agent("t1", "done"), agent("t2", "blocked"), agent("t3", "done")];

expect("done agent sits", creatureArt(focus("t1"), species, list), "mods/pasture/art/puff-sit.svg");
expect("blocked agent stands", creatureArt(focus("t2"), species, list), "mods/pasture/art/wisp-stand.svg");
expect("agent without a creature", creatureArt(focus("t3"), species, list), null);
expect("agent gone from the list stands", creatureArt(focus("t1"), species, []), "mods/pasture/art/puff-stand.svg");
expect("no species published yet", creatureArt(focus("t1"), undefined, list), null);
expect("notification without an action", creatureArt(undefined, species, list), null);
expect("action that is not about an agent", creatureArt({ name: "space.new", args: { terminal: "t1" } }, species, list), null);

for (const kind of ["puff", "capling", "noodle", "wisp", "nook", "sprig", "flap"]) {
  for (const status of ["working", "blocked", "done", "idle", "unknown"]) {
    const art = creatureArt(focus("t9"), { t9: kind }, [agent("t9", status)]);
    if (!existsSync(`${root}${art}`)) {
      failures.push(`${kind} ${status}: ${art} does not exist`);
      continue;
    }
    const size = /<svg[^>]* width="(\d+)" height="(\d+)"/.exec(readFileSync(`${root}${art}`, "utf8"));
    if (!size || Math.min(+size[1], +size[2]) < SHARP) failures.push(`${kind} ${status}: ${art} declares ${size ? `${size[1]}x${size[2]}` : "no size"}, under ${SHARP} px`);
  }
}

if (failures.length) {
  console.log(`FAIL\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("PASS");

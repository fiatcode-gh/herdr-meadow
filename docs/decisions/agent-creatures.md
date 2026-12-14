# Agents list: creatures as agent icons

Each agent row in the sidebar's Agents list shows that agent's pasture
creature where the harness icon was, so the same creature names the agent in
the strip, in notifications and in the list. The creature always stands, and
the row's tooltip adds the harness's name. With Creatures off, or
before the pasture has given the agent a creature, the row shows its harness
icon exactly as before. The folded rail's agent cells follow the same rule.
Code: `mods/meadow-sidebar/creature.js` (`creatureArt`, no imports) and
`mods/meadow-sidebar/agents.js` (`AgentList.row`, the rail in
`AgentList.rows`); proof: `node scripts/sidebar-check.js`. Work: `9426e0c`.

## Decisions

- **The species come from shared `pasture.species`** (`{ address: species }`),
  which the pasture already publishes for `meadow-toast`. The pasture's
  assignment and publishing are unchanged.
- **The standing pose for every state** (user, 2026-12-14). The first build
  followed the state, as the strip and notifications do (needs you stands,
  done sits, working walks, idle sleeps); in a 16 px row next to the status
  mark that said the state twice, and one standing creature reads as the
  agent's face. A mod cannot import another mod's file, so
  `creature.js` repeats the art file name, as `meadow-toast/creature.js`
  does.
- **16 px in both styles.** The art is a 16 × 16 grid, so at 16 px each art
  pixel is one screen pixel and stays sharp. The harness icon keeps its
  15 px (Smooth) and 16 px (Pixel).
- **The harness name moves to the tooltip** (`program.name`, a last ` · `
  part) only when the icon is a creature, so the harness stays findable
  (user, 2026-12-14). It is left out when the row's detail (the rail: its
  tab name) already is that name, so a fresh Claude tab never reads
  `Claude · Claude`.
- **Harness icon when there is no creature:** Creatures off
  (`layoutOptions().creatures === false`) or no entry for the agent's
  address. Then the row builds the same elements as before, tooltip
  included (user, 2026-12-14).
- **Agent rows and the folded rail change.** The creature sits in the same
  `agent-icon-*` box, so clicking it still folds or shows helpers. The rail
  was added after the first build so the folded sidebar names agents the
  same way (user, 2026-12-14); its tooltip adds the harness after
  `space · tab`. Helper rows (`subRow`) keep the harness icon.

## Rejected

- **A harness badge on the creature:** left out; the tooltip names the
  harness instead.
- **Animating the icon** (walk frames, hops, bubbles): left out; the strip
  animates, the list shows a still pose.
- **Creatures elsewhere** (tab bar, pane headers, the sort menu): left out;
  only Agents list rows and the rail change.

## Traps

- **`herdr-app check` has no agents and no `pasture.species`**, so its first
  frame never draws an agent row; the `--print-spec` comparison only shows the
  mod still loads and draws the same. The row rule is proved by
  `scripts/sidebar-check.js`; the row itself only live.
- **Pose and art names live in three places:** `mods/pasture/main.js`,
  `mods/meadow-toast/creature.js` and `mods/meadow-sidebar/creature.js`. A
  renamed pose or species file breaks the other two; both checks fail on a
  missing picture.
- **`install.sh` copies tracked files only**, so `creature.js` must be
  `git add`ed before installing.
- **Merging Herdr's `sheet-side` changes:** `creature.js` is the mod's own,
  but in `agents.js` the `creature.js` import, the `agentIcon` function,
  `row`'s `art` parameter and its icon and tooltip lines, and in `rows` the
  `species`/`artOf` lines, the rail cell and the `row` call differ from
  upstream and conflict if Herdr edits them.

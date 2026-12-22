# Pasture: a random species for a new agent

A new agent's creature used to be the species its address hashed to, so
addresses such as `t1` always hashed the same way and the strip opened with
the same creature every time. Now a new agent gets a species picked at random
from those no agent on the strip has (any of them once every species is
taken), and keeps it for as long as it keeps its address. This is the first
step of growing the pasture from 7 to 32 species. Code:
`mods/pasture/species.js` and `assignSpecies` in `mods/pasture/main.js`;
proof: `node scripts/species-check.js`. Work: `c441067`, `6d8f6c6`, `6b8238f`.

## Decisions

- **Random among the free species, not fully random** (user, 2026-12-16), so
  no two creatures on the strip match until every species is in use. "On the
  strip" counts agents folded into the `+N` chip.
- **Agents picked in the same render count as taken** for the ones after
  them.
- **The random source is a parameter** (`Math.random` by default), so the
  check runs the pick with a seeded source and stays deterministic.
- **No address-hash fallback.** Every agent in the list has a species before
  anything is drawn, and a leaver carries its own, so the old
  `SPECIES[hash(id) % …]` fallbacks were removed rather than kept as a second
  rule that would now disagree with the pick.

- **A species lives as long as its agent** (user, 2026-12-18). Keeping it per
  address forever meant one pick per address: a shell running one agent after
  another, and `t1` after each core restart, always showed the same creature.
  An ended agent's species is forgotten once its creature has walked off. A
  saved species also stores its terminal's `created_ms` (`terminals()`; not
  in `AgentInfo`) and is dropped when the address now names a terminal
  created at another time, which covers agents that ended while Pasture was
  not running. Entries saved before this have no time and get one new pick.

## Rejected

- **Fully random**, ignoring what is on the strip: two creatures could match
  while other species were still free.

## Traps

- **Order in `render`:** `assignSpecies` runs after the loop over ended
  agents. Its prune (more than 64 saved) deletes addresses not in the list,
  so run earlier it could drop a leaver's species before the leaver record
  copied it.
- **The prune keeps creatures still walking off** (`this.leaving`), so an
  agent that comes back before its creature is gone gets the same species.
  With the old hash pick a lost entry mostly came back the same; with a
  random pick it would not.
- Neither rule has a Node check: both live in `main.js`, which needs Herdr.
  Both were checked live on 2026-12-22 with 66 to 69 agents (up to 67 test
  terminals): a creature walking off kept its species while a new agent's
  arrival ran the prune, and an agent that came back while its creature was
  walking off kept its species through a prune too. To make an agent leave
  and come back at the same address, run the scratch agent inside a shell:
  Ctrl+C ends it, and running it again brings it back.

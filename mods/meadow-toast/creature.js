// Herdr's own agent notifications go to the agent when clicked
// (`agent.focus {terminal}`), and the pasture publishes each agent's species
// in shared `pasture.species` ({ address: species }). Together they say which
// creature a notification is about. A mod can't import another mod's file, so
// the poses repeat the pasture's: blocked stands, done sits, working walks,
// idle sleeps.

const POSE = { blocked: "stand", done: "sit", working: "walk-a", idle: "sleep" };

/** The creature picture (app-home relative) for a notification's agent, or null when it has none. */
export function creatureArt(action, species, agents) {
  const address = action?.name === "agent.focus" ? action.args?.terminal : null;
  const kind = address ? species?.[address] : null;
  if (typeof kind !== "string") return null;
  const status = agents.find((a) => a.address === address)?.status;
  return `mods/pasture/art/${kind}-${POSE[status] ?? "stand"}.svg`;
}

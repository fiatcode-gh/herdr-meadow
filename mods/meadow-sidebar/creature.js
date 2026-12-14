// The pasture publishes each agent's species in shared `pasture.species`
// ({ address: species }), so an Agents list row can show the same creature the
// strip and notifications show. A mod can't import another mod's file, so the
// art file name repeats the pasture's. The icon always stands: the row's
// status mark already tells the state.

/** The creature picture (app-home relative) for an agent's icon, or null for its harness icon. */
export function creatureArt(species, address, creaturesOn) {
  const kind = creaturesOn ? species?.[address] : null;
  if (typeof kind !== "string") return null;
  return `mods/pasture/art/${kind}-stand.svg`;
}

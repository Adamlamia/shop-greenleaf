// CORE — do not edit in forks.
// Facet filter slot (adjudication row 11: DEFERRED). Polywood's facet
// sidebar (desktop) / full-screen drawer (mobile, spec §3.4) needs an
// attribute/facet model the Prisma schema does not have — no schema
// changes this round. The slot renders nothing; it exists so the PLP
// skeleton already reserves the mount point and layout position.
export function FilterPanelSlot() {
  // TODO(post-v1): facet sidebar/drawer (facet groups, counts, APPLY/CLEAR
  // — spec §3.4) once an attribute model exists; desktop variant pushes the
  // product grid from 4 to 3 columns (spec §3.3), mobile uses DrawerShell.
  return null;
}

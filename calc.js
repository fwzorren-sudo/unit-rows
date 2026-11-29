// Reconstitution calculator helpers. U-100 syringe: one tick = one unit = 0.01 mL.
// Pure functions so they can be tested in Node (see tests/check-conversions.mjs).

export const UNITS_PER_ML = 100;

// mg delivered by one unit (tick) for a vial of `mg` peptide reconstituted with `mL` water.
export function mgPerUnit(mg, mL) {
  if (!(mg > 0) || !(mL > 0)) return null;
  return mg / mL / UNITS_PER_ML;
}

// Units (ticks) needed for a target dose in mg.
export function unitsForDose(mg, mL, doseMg) {
  const per = mgPerUnit(mg, mL);
  if (!per || !(doseMg > 0)) return null;
  return doseMg / per;
}

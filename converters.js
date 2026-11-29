// Conversion library. Each entry is a two-way pair: a2b converts a->b, b2a converts b->a.
// Pure functions so they can be tested in Node (see tests/check-conversions.mjs).

export const CONVERTERS = [
  { id: 'cm_in',  label: 'cm ↔ in',   a: 'cm', b: 'in', a2b: (x) => x / 2.54,          b2a: (x) => x * 2.54 },
  { id: 'kg_lb',  label: 'kg ↔ lb',   a: 'kg', b: 'lb', a2b: (x) => x / 0.45359237,    b2a: (x) => x * 0.45359237 },
  { id: 'm_ft',   label: 'm ↔ ft',    a: 'm',  b: 'ft', a2b: (x) => x / 0.3048,        b2a: (x) => x * 0.3048 },
  { id: 'km_mi',  label: 'km ↔ mi',   a: 'km', b: 'mi', a2b: (x) => x / 1.609344,      b2a: (x) => x * 1.609344 },
  { id: 'c_f',    label: '°C ↔ °F', a: '°C', b: '°F', a2b: (x) => x * 9 / 5 + 32, b2a: (x) => (x - 32) * 5 / 9 },

  // Extra common pairs available from the "add converter" list.
  { id: 'mm_in',  label: 'mm ↔ in',   a: 'mm', b: 'in', a2b: (x) => x / 25.4,          b2a: (x) => x * 25.4 },
  { id: 'g_oz',   label: 'g ↔ oz',    a: 'g',  b: 'oz', a2b: (x) => x / 28.349523125,  b2a: (x) => x * 28.349523125 },
  { id: 'l_gal',  label: 'L ↔ gal US', a: 'L', b: 'gal', a2b: (x) => x / 3.785411784,   b2a: (x) => x * 3.785411784 },
  { id: 'm_yd',   label: 'm ↔ yd',    a: 'm',  b: 'yd', a2b: (x) => x / 0.9144,         b2a: (x) => x * 0.9144 },
  { id: 'c_k',    label: '°C ↔ K', a: '°C', b: 'K', a2b: (x) => x + 273.15,   b2a: (x) => x - 273.15 },
  { id: 'm2_ft2', label: 'm² ↔ ft²', a: 'm²', b: 'ft²', a2b: (x) => x * 10.7639104167, b2a: (x) => x / 10.7639104167 },
  { id: 'mph_kmh', label: 'mph ↔ km/h', a: 'mph', b: 'km/h', a2b: (x) => x * 1.609344, b2a: (x) => x / 1.609344 },
  { id: 'lb_oz',  label: 'lb ↔ oz',  a: 'lb', b: 'oz', a2b: (x) => x * 16,             b2a: (x) => x / 16 },
  { id: 'l_qt',   label: 'L ↔ qt US', a: 'L', b: 'qt', a2b: (x) => x / 0.946352946,    b2a: (x) => x * 0.946352946 },
  { id: 'f_k',    label: '°F ↔ K', a: '°F', b: 'K', a2b: (x) => (x - 32) * 5 / 9 + 273.15, b2a: (x) => (x - 273.15) * 9 / 5 + 32 },
  { id: 'kg_st',  label: 'kg ↔ st',  a: 'kg', b: 'st', a2b: (x) => x / 6.35029318,     b2a: (x) => x * 6.35029318 },
  { id: 'in_ft',  label: 'in ↔ ft',  a: 'in', b: 'ft', a2b: (x) => x / 12,              b2a: (x) => x * 12 },
  { id: 'ml_tsp', label: 'mL ↔ tsp', a: 'mL', b: 'tsp', a2b: (x) => x / 4.92892159,    b2a: (x) => x * 4.92892159 },
];

export const DEFAULT_ORDER = ['cm_in', 'kg_lb', 'm_ft', 'km_mi', 'c_f'];

export function byId(id) {
  return CONVERTERS.find((c) => c.id === id);
}


// Display helper: 6 significant digits, trailing zeros trimmed.
export function formatNumber(n) {
  if (!Number.isFinite(n)) return '';
  if (n === 0) return '0';
  const s = n.toPrecision(6);
  if (s.includes('e')) return s;
  return s.includes('.') ? s.replace(/0+$/, '').replace(/\.$/, '') : s;
}

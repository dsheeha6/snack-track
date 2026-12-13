// Nudging a logged amount up and down. Entries store the amount as the words
// the parser or the person used ("1 plate", "6 oz", "2 tbsp"), so this reads
// the number out, steps it, and writes the words back.

export type Amount = { n: number; unit: string };

const FRACTIONS: Record<string, number> = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3 };

// Never pluralised.
const ABBREVIATIONS = new Set(['g', 'kg', 'mg', 'oz', 'lb', 'lbs', 'ml', 'l', 'tbsp', 'tsp', 'cal', 'kcal']);

/** Reads "1 1/2 cups", "½ plate", "0.5 cup", "a handful", "6oz". No number means one of it. */
export function readAmount(raw: string | null | undefined): Amount {
  const q = (raw ?? '').trim();
  if (!q) return { n: 1, unit: 'serving' };
  const m = q.match(/^(\d+(?:\.\d+)?|\.\d+)?\s*(?:(\d+)\/(\d+)|([½¼¾⅓⅔]))?\s*(.*)$/);
  if (m && (m[1] || m[2] || m[4])) {
    // "3/4 cup" lands here as 3 + "/4 cup" unless the plain fraction is tried first.
    const plain = q.match(/^(\d+)\/(\d+)\s*(.*)$/);
    if (plain && Number(plain[2]) > 0) return { n: Number(plain[1]) / Number(plain[2]), unit: plain[3].trim() };
    const part = m[2] && Number(m[3]) > 0 ? Number(m[2]) / Number(m[3]) : m[4] ? FRACTIONS[m[4]] : 0;
    const n = Number(m[1] ?? 0) + part;
    if (n > 0) return { n, unit: m[5].trim() };
  }
  const one = q.match(/^(?:an?|one)\s+(?!few\b|couple\b|little\b|bit\b)(.+)$/i);
  if (one) return { n: 1, unit: one[1] };
  // "some", "a few slices", "small piece": no count to step, so it becomes a
  // multiple of what they said ("1½ × a few slices").
  return { n: 1, unit: `× ${q}` };
}

/** How far one tap moves: grams in tens, ounces by one, everything else by half. */
export function amountStep(unit: string): number {
  const u = unit.toLowerCase().split(/[\s(]/)[0];
  if (u === 'g' || u === 'ml' || u === 'grams' || u === 'gram') return 10;
  if (u === 'oz' || u === 'ounce' || u === 'ounces' || u === 'fl') return 1;
  return 0.5;
}

/** Next stop on the grid, so 170 g goes to 180 and 2.3 cups to 2.5. Null when there's nowhere lower. */
export function stepAmount(n: number, unit: string, direction: 1 | -1): number | null {
  const step = amountStep(unit);
  const next = direction === 1 ? (Math.floor(n / step + 1e-6) + 1) * step : (Math.ceil(n / step - 1e-6) - 1) * step;
  return next > 0 ? next : null;
}

export function writeAmount({ n, unit }: Amount): string {
  const whole = Math.floor(n + 1e-6);
  const rest = n - whole;
  const glyph = Object.entries(FRACTIONS).find(([, v]) => Math.abs(v - rest) < 0.01)?.[0];
  const number = glyph ? `${whole || ''}${glyph}` : String(Math.round(n * 100) / 100);
  return `${number} ${countUnit(unit, n)}`.trim();
}

// "1 plate" -> "2 plates". Only for a single plain word: guessing at "large egg"
// or "slice of pizza" makes nonsense. A "(52g)" note describes the old amount,
// so it's dropped instead of left there being wrong.
function countUnit(unit: string, n: number): string {
  const u = unit.replace(/\s*\([^)]*\)/g, '').trim();
  if (!/^[a-z]+$/i.test(u) || ABBREVIATIONS.has(u.toLowerCase())) return u;
  const one = singular(u);
  if (n <= 1) return one;
  if (one !== u) return u;
  if (/(s|x|ch|sh)$/i.test(one)) return `${one}es`;
  if (/[^aeiou]y$/i.test(one)) return `${one.slice(0, -1)}ies`;
  return /f$/i.test(one) && one.toLowerCase().endsWith('loaf') ? `${one.slice(0, -1)}ves` : `${one}s`;
}

function singular(u: string): string {
  if (/ies$/i.test(u) && u.length > 4) return `${u.slice(0, -3)}y`;
  if (/(sses|xes|ches|shes)$/i.test(u)) return u.slice(0, -2);
  return /[^s]s$/i.test(u) && u.length > 3 ? u.slice(0, -1) : u;
}

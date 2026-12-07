// What the pages show for one state, derived from its results file and the user's view: the
// selected case's increment and total, the user's assumption changes, and the compare table's
// ranking. Pure functions (no React), so the rules are tested in viewmodel.test.ts.
import { adjust, type Adjusted, type RegisterValues } from '../engine/rescale.ts';
import { fmtShare, horizonText } from './format.ts';
import { caseKey, type CaseSel, type Settings } from './route.ts';
import {
  type HumanReview,
  type LawFeature,
  type LawScenario,
  type LMH,
  type Outcome,
  type Results,
  type ScenarioName,
  type TornadoBar,
} from '../types/results.ts';

export interface ScenarioView {
  name: ScenarioName;
  label: string;
  formula: string;
  benchmark: LMH & { outcome: Outcome; interpretation: string };
  caseKey: string;
  caseLabel: string;
  status: string;
  share: number;
  delay: number;
  /** The increment in permits under the selected case (the register default unless a case is chosen). */
  increment: LMH;
  /** The forecast years the increment and total cover. */
  years: number[];
  total: LMH;
  /** Increment x completed homes per permit (shown beside ADU permits). */
  homes: LMH;
  adjusted: Adjusted;
  /** Middle increment / middle baseline: a secondary label only (permits first). */
  shareOfBaseline: number;
  lawNote: string;
  humanReview: { tag: string; text: string } | null;
  /** "register" when a current-law file covers this reform, "default" when none does (strength 0). */
  lawSource: string;
  zeroNote: string | null;
  mover: TornadoBar | null;
}

function scale(x: LMH, f: number): LMH {
  return { low: x.low * f, mid: x.mid * f, high: x.high * f };
}

/**
 * The law-check lead sentence on a card and the Scenario page, from the register's feature statuses,
 * coverage share and current strength. It describes the law, never the result.
 */
export function lawCheckLead(law: LawScenario, stateName: string, years: number[]): string {
  const total = law.features.length;
  const inLaw = law.features.filter((f) => f.status === 'supported_with_limits').length;
  const count = `${inLaw} of ${total} benchmark features ${inLaw === 1 ? 'is' : 'are'} in ${stateName} law`;
  const s = law.current_strength;
  if (s === 0) {
    const why = inLaw > 0 ? ', but not the core one, so none of the reform counts as in law' : ', so none of the reform counts as in law';
    return `${count}${why}: all of it is new.`;
  }
  const cov = law.coverage?.share ?? 1;
  return `${count}; the law reaches ${fmtShare(cov)} of the state's detached homes ${horizonText(years)}; ${fmtShare(s)} of the reform is already in law and ${fmtShare(1 - s)} is new.`;
}

/** The feature status values of src/hre/current_law/schema.py, each mapped once to its words and tag tone. */
export const FEATURE_STATUS: Record<string, { text: string; tone: 'lime' | 'outline' | 'sunshine' | 'sand' }> = {
  supported_with_limits: { text: 'in law', tone: 'lime' },
  differs: { text: 'not in law', tone: 'outline' },
  not_yet_effective: { text: 'not yet in force', tone: 'sunshine' },
  unknown: { text: 'unknown', tone: 'sand' },
};

/** "in law", "in law from 2027-01-01", "not in law", ... for one feature row. */
export function featureStatusText(f: LawFeature): string {
  const base = FEATURE_STATUS[f.status]?.text ?? f.status.replace(/_/g, ' ');
  return f.status === 'supported_with_limits' && f.in_effect_from ? `${base} from ${f.in_effect_from}` : base;
}

/** The limitation lines a card shows: those on features not in law, each once (the Scenario page shows every line). */
export function cardLimitations(features: LawFeature[]): string[] {
  const out: string[] = [];
  for (const f of features) {
    if (f.status === 'supported_with_limits') continue;
    for (const t of f.limitations ?? []) if (!out.includes(t)) out.push(t);
  }
  return out;
}

/** The equal-weights assumption behind the feature share, said out loud. */
export function equalWeightsText(n: number): string {
  const share = ({ 2: 'half', 3: 'a third', 4: 'a quarter' } as Record<number, string>)[n] ?? `one ${n}th`;
  return `Each of the ${n} features counts ${share} of the reform; the model has no evidence on how much of the source policy's effect came from any one feature.`;
}

/** The review status of a current-law record as a short tag and the sentence beside it; null when the state has no file. */
export function humanReviewText(h: HumanReview | null): { tag: string; text: string } | null {
  if (h === null) return null;
  if (h.status === 'reviewed') return { tag: 'Reviewed', text: `Reviewed${h.by ? ` by ${h.by}` : ''}${h.date ? ` on ${h.date}` : ''}.` };
  return { tag: 'Team reading', text: "Quotes checked against the statute's page; the feature reading is the team's, not a lawyer's." };
}

export function scenarioView(
  r: Results,
  name: ScenarioName,
  register: Record<string, RegisterValues>,
  settings: Settings,
  caseSel: CaseSel,
): ScenarioView {
  const s = r.scenarios[name];
  const key = caseKey(caseSel);
  const cs = s.cases[key] ?? s.cases.register_default;
  const increment = key === 'register_default' ? s.increment.estimate : cs.estimate_permits;
  const base = r.baseline.state;
  const inc = s.increment.estimate;
  // homes per permit is one factor per scenario; read it at mid first (the most digits), then high, low
  const homesRatio = (['mid', 'high', 'low'] as const).map((lv) => (inc[lv] ? s.increment.completed_homes_equivalent[lv] / inc[lv] : null)).find(
    (x): x is number => x !== null,
  ) ?? 1;
  const zero = [...(s.factors.notes ?? []), ...s.notes].find((n) => /^No block group within/.test(n)) ?? null;
  return {
    name,
    label: s.label,
    formula: s.formula,
    benchmark: s.benchmark,
    caseKey: key,
    caseLabel: cs.label,
    status: key === 'register_default' ? s.increment.status : cs.status,
    share: key === 'register_default' ? s.increment.newly_affected_share : cs.newly_affected_share,
    delay: cs.delay_years,
    increment,
    years: s.increment.years,
    total: { low: base.low + increment.low, mid: base.mid + increment.mid, high: base.high + increment.high },
    homes: scale(increment, homesRatio),
    adjusted: adjust(s, register, settings, key),
    shareOfBaseline: base.mid ? increment.mid / base.mid : 0,
    lawNote: s.increment.current_law.note,
    humanReview: humanReviewText(s.increment.current_law.human_review),
    lawSource: s.increment.current_law.source,
    zeroNote: zero,
    mover: s.tornado[0] ?? null,
  };
}

export interface Flip {
  above: ScenarioName;
  below: ScenarioName;
  level: 'low' | 'high';
}

/**
 * Rank scenarios by their middle increment (all in permits, so comparable), largest first, and
 * list every pair whose order reverses at the low or high end (ties are not reversals).
 */
export function rankIncrements(rows: Array<{ name: ScenarioName; increment: LMH }>): {
  order: ScenarioName[];
  flips: Flip[];
} {
  const order = [...rows].sort((a, b) => b.increment.mid - a.increment.mid || a.name.localeCompare(b.name));
  const flips: Flip[] = [];
  for (let i = 0; i < order.length; i++) {
    for (let j = i + 1; j < order.length; j++) {
      const a = order[i];
      const b = order[j];
      if (!(a.increment.mid > b.increment.mid)) continue;
      for (const level of ['low', 'high'] as const) {
        if (a.increment[level] < b.increment[level]) flips.push({ above: a.name, below: b.name, level });
      }
    }
  }
  return { order: order.map((r) => r.name), flips };
}

export function registerLookup(entries: RegisterValues[]): Record<string, RegisterValues> {
  return Object.fromEntries(entries.map((e) => [e.id, e]));
}

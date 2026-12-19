// What the pages show for one state, derived from its results file and the user's view: the
// selected case's increment and total, the user's assumption changes, the state page's ranking,
// its law clause and reading notes. Pure functions (no React), so the rules are tested in
// viewmodel.test.ts.
import { adjust, type Adjusted, type RegisterValues } from '../engine/rescale.ts';
import { fmtCount, fmtShare, horizonText, joinWords, midText } from './format.ts';
import { SHORT } from './names.ts';
import { caseKey, type CaseSel, type Settings } from './route.ts';
import {
  type Combined,
  type FeeSurvey,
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
  /** "register" when a current-law file covers this reform, "default" when none does (strength 0). */
  lawSource: string;
  mover: TornadoBar | null;
}

/** How many benchmark features the record lists, and how many of them are in law. */
function lawCounts(law: LawScenario): { total: number; inLaw: number } {
  const features = law.features ?? [];
  return { total: features.length, inLaw: features.filter((f) => f.status === 'supported_with_limits').length };
}

/**
 * The law-check lead sentence on the reform page, from the register's feature statuses, coverage
 * share and current strength. It describes the law, never the result.
 */
export function lawCheckLead(law: LawScenario, stateName: string, years: number[]): string {
  const { total, inLaw } = lawCounts(law);
  const count = `${inLaw} of ${total} benchmark features ${inLaw === 1 ? 'is' : 'are'} in ${stateName} law`;
  const s = law.current_strength;
  const quantified = law.strength_method === 'quantified';   // measured on the reform's own homes, county by county
  if (s === 0) {
    const where = quantified ? ", but not where this reform's homes would be built" : ', but not the core one';
    const why = inLaw > 0 ? `${where}, so none of the reform counts as in law` : ', so none of the reform counts as in law';
    return `${count}${why}: all of it is new.`;
  }
  if (quantified) return `${count}; weighted by where and when it applies, ${fmtShare(s)} of the reform is already in law and ${fmtShare(1 - s)} is new.`;
  const cov = law.coverage?.share ?? 1;
  return `${count}; the law reaches ${fmtShare(cov)} of the state's detached homes ${horizonText(years)}; ${fmtShare(s)} of the reform is already in law and ${fmtShare(1 - s)} is new.`;
}

/**
 * The law clause under a reform's bar on the state page: one plain sentence from the same register fields
 * (feature statuses, coverage share, current strength). `law` is undefined when no file covers the reform;
 * `main` is the reform's main part as readings.md words it, named where the state lacks only it.
 */
export function lawClause(law: LawScenario | undefined, stateName: string, main = ''): string {
  if (!law) return 'Not checked: the estimate assumes none of this is law yet.';
  const { total, inLaw } = lawCounts(law);
  if (law.current_strength === 0) {
    if (inLaw > 0 && law.strength_method === 'quantified') {
      return `${stateName} has ${inLaw} of the ${total} parts of this reform, but not where its homes would be built, so the estimate counts none of it as in place.`;
    }
    return inLaw > 0
      ? `${stateName} has ${inLaw} of the ${total} parts of this reform, but not the main one: ${main}. So the estimate counts none of it as in place.`
      : `${stateName} law doesn't require this statewide today.`;
  }
  if (inLaw === total && law.current_strength >= 1) return `${stateName} already has all ${total} parts of this reform, so none of it would be new.`;
  if (law.strength_method === 'quantified') {
    return `${stateName} already has ${inLaw} of the ${total} parts of this reform. Counting where and when it applies, current law covers ${fmtShare(law.current_strength)} of the change; the estimate counts the other ${fmtShare(1 - law.current_strength)}.`;
  }
  const cov = law.coverage?.share ?? 1;
  const parts = `${stateName} already has ${inLaw} of the ${total} parts of this reform`;
  if (cov < 1) {
    return `${parts} in places holding ${fmtShare(cov)} of its detached homes. After allowing for where and when the rules apply, the estimate treats ${fmtShare(law.current_strength)} of it as already in place.`;
  }
  if (inLaw === total) {
    return `${stateName} already has all ${total} parts of this reform. After allowing for where and when the rules apply, the estimate treats ${fmtShare(law.current_strength)} of it as already in place.`;
  }
  return `${parts}, so only the rest counts.`;
}

/** A middle as a sentence says it: "845", or below 50 permits "about 0" (the page's rounding, without the plus). */
const midWords = (mid: number) => midText(mid).replace(/^\+/, '');

/**
 * The reform page's one summary under the big number: the reform, the published middle and its years, and
 * the published range unless the reader's own estimate follows (yoursText). Where part of the reform is
 * already law (`partly`), the number is what the rest adds.
 */
export function plainSummary(stateName: string, rules: string, years: number[], published: LMH, partly: boolean, yours: boolean): string {
  const under = partly ? `Beyond what ${stateName} law already allows, under` : 'Under';
  const est = `${under} ${rules}, we estimate ${stateName} could permit ${midWords(published.mid)} more homes from ${years[0]} through ${years[years.length - 1]}.`;
  return yours ? est : `${est} Estimates range from ${fmtCount(published.low)} to ${fmtCount(published.high)}.`;
}

/** The reader's own estimate beside the published one, naming the case they chose (null for the default). */
export function yoursText(published: LMH, yours: number, caseLabel: string | null): string {
  const how = caseLabel ? `With your assumptions and the case "${caseLabel}"` : 'With your assumptions';
  return `${how}, the estimate changes from ${midWords(published.mid)} to ${midWords(yours)}. The published range is ${fmtCount(published.low)} to ${fmtCount(published.high)}.`;
}

/**
 * The reform page's "What's already law" headline, from the same fields as the clause: no file, nothing in
 * law, parts without the main one, or parts in law.
 */
export function lawHeadline(law: LawScenario | undefined, stateName: string): string {
  if (!law) return 'Not checked';
  const { total, inLaw } = lawCounts(law);
  const count = `${inLaw} of ${total} parts ${inLaw === 1 ? 'is' : 'are'} ${stateName} law`;
  if (law.current_strength === 0) {
    if (inLaw > 0 && law.strength_method === 'quantified') return `${count}, but not where the homes would be built`;
    return inLaw > 0 ? `${count}, but not the main one` : `${stateName} law doesn't require this statewide`;
  }
  return count;
}

/**
 * One more sentence under a transit bar where a bundle field supports it: the state has no stop in the
 * data, or under 2% of its detached homes within half a mile of one. (The fees row is feeLine.)
 */
export function readingNote(r: Results, name: ScenarioName, stateName: string): string | null {
  if (name === 'tod') {
    const detached = (r.scenarios.adu.factors.exposure ?? []).reduce((a, b) => a + b, 0);
    const near = Number(r.scenarios.tod.diagnostics.homes_within_half_mile ?? 0);
    const stop = 'within half a mile of a rail, streetcar or ferry stop';
    if (near === 0) return `In ${stateName}, the model counts no homes ${stop}. That's why this estimate is zero. Bus routes aren't counted.`;
    if (detached > 0 && near / detached < 0.02) return `Fewer than 2% of ${stateName}'s detached homes are ${stop}, so this estimate is small.`;
  }
  return null;
}

/** The engine's one fee sentence (the fee limit that names the challenge's $50,000), for the printed brief. */
export function feeNote(r: Results): string {
  return r.scenarios.fees.limits.find((l) => l.includes('$50,000')) ?? '';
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

/** The limitation lines under the checklist: those on features not in law, each once (the feature table shows every line). */
export function cardLimitations(features: LawFeature[]): string[] {
  const out: string[] = [];
  for (const f of features) {
    if (f.status === 'supported_with_limits') continue;
    for (const t of f.limitations ?? []) if (!out.includes(t)) out.push(t);
  }
  return out;
}

/** The equal-weights assumption behind the feature share, stated on the page. */
export function equalWeightsText(n: number): string {
  const share = ({ 2: 'half', 3: 'a third', 4: 'a quarter' } as Record<number, string>)[n] ?? `one ${n}th`;
  return `Each of the ${n} features counts ${share} of the reform; the model has no evidence on how much of the source policy's effect came from any one feature.`;
}

/** The review status of a current-law record as a short tag and the sentence beside it; null when the state has no file. */
export function humanReviewText(h: HumanReview | null): { tag: string; text: string } | null {
  if (h === null) return null;
  if (h.status === 'reviewed') return { tag: 'Reviewed', text: `Reviewed${h.by ? ` by ${h.by}` : ''}${h.date ? ` on ${h.date}` : ''}.` };
  return { tag: 'Team reading', text: "Quotes checked against the statute's page; the feature reading is the team's own, and no lawyer has checked it." };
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
  const cs = s.cases[key];
  const increment = key === 'register_default' ? s.increment.estimate : cs.estimate_permits;
  const base = r.baseline.state;
  const inc = s.increment.estimate;
  // homes per permit is one factor per scenario; read it at mid first (the most digits), then high, low
  const homesRatio = (['mid', 'high', 'low'] as const).map((lv) => (inc[lv] ? s.increment.completed_homes_equivalent[lv] / inc[lv] : null)).find(
    (x): x is number => x !== null,
  ) ?? 1;
  return {
    name,
    benchmark: s.benchmark,
    caseKey: key,
    caseLabel: cs.label,
    status: key === 'register_default' ? s.increment.status : cs.status,
    share: key === 'register_default' ? s.increment.newly_affected_share : cs.newly_affected_share,
    delay: cs.delay_years,
    increment,
    years: s.increment.years,
    total: { low: base.low + increment.low, mid: base.mid + increment.mid, high: base.high + increment.high },
    homes: { low: increment.low * homesRatio, mid: increment.mid * homesRatio, high: increment.high * homesRatio },
    adjusted: adjust(s, register, settings, key),
    shareOfBaseline: base.mid ? increment.mid / base.mid : 0,
    lawNote: s.increment.current_law.note,
    lawSource: s.increment.current_law.source,
    mover: s.tornado[0] ?? null,
  };
}

/** The reforms that lead one assumption set (more than one on a tie at the shown count; none when every one is zero). */
function leaders(rows: Array<{ name: ScenarioName; increment: LMH }>, level: keyof LMH): ScenarioName[] {
  const top = Math.max(...rows.map((r) => Math.round(r.increment[level])));
  return top > 0 ? rows.filter((r) => Math.round(r.increment[level]) === top).map((r) => r.name) : [];
}

/**
 * Rank scenarios by their middle increment (all in permits, so comparable), largest first, and the state
 * page's one line on which reform leads under the middle, low and high assumptions, shown only when the
 * leader differs between them.
 */
export function rankIncrements(rows: Array<{ name: ScenarioName; increment: LMH }>): { order: ScenarioName[]; lead: string } {
  const order = [...rows].sort((a, b) => b.increment.mid - a.increment.mid || a.name.localeCompare(b.name));
  const sets = (['mid', 'low', 'high'] as const).map((level) => ({ level, names: leaders(order, level) }));
  if (new Set(sets.map((x) => x.names.join())).size === 1) return { order: order.map((r) => r.name), lead: '' };
  const lead = sets.map(({ level, names }) => {
    const set = `Under the ${level === 'mid' ? 'middle' : level} assumptions`;
    if (!names.length) return `${set}, none shows an increase.`;
    const value = midText(order.find((r) => r.name === names[0])!.increment[level]);
    const plural = names.length > 1;
    const verb = level === 'mid' ? `${plural ? 'have' : 'has'} the largest estimate` : plural ? 'lead' : 'leads';
    return `${set}, ${joinWords(names.map((n) => SHORT[n]))} ${verb} (${value}).`;
  });
  return { order: order.map((r) => r.name), lead: lead.join(' ') };
}

/** The middle a bar shows: the reader's value where the page computes one, else the published middle. */
export function shownMid(v: ScenarioView): number {
  return v.adjusted.exactness !== 'unchanged' && v.adjusted.value !== null ? v.adjusted.value : v.increment.mid;
}

/** The end of a chart's scale: the largest high end or reader's value over the views given (both states' in compare mode, so their bars share one scale). */
export function chartMax(...charts: ScenarioView[][]): number {
  return Math.max(1, ...charts.flat().map((v) => Math.max(v.increment.high, v.adjusted.value ?? 0)));
}

/**
 * The state page's ranking, on the middle each bar shows. Where the page can't compute the reader's change
 * for some reform, its bar still shows the default, so nothing is ranked: the default order stays and the
 * line names those reforms. Where the top two middles are within `closeShare` of the leader
 * (content/close_call.json), the line says they could swap.
 */
export function rankViews(views: ScenarioView[], closeShare: number): ReturnType<typeof rankIncrements> {
  const stale = views.filter((v) => v.adjusted.exactness === 'not_available').map((v) => SHORT[v.name]);
  if (stale.length) {
    const lead = `This page can't compute your changes for ${joinWords(stale)}, so ${stale.length > 1 ? 'those bars still show' : 'that bar still shows'} the default values. The bars keep the default order and no reform is named the largest.`;
    return { order: rankIncrements(views).order, lead };
  }
  const rows = views.map((v) => ({ name: v.name, increment: { ...v.increment, mid: shownMid(v) } }));
  const ranked = rankIncrements(rows);
  const [a, b] = ranked.order.map((n) => rows.find((r) => r.name === n)!.increment.mid);
  if (!(a > 0 && a - b < closeShare * a)) return ranked;
  const close = `${SHORT[ranked.order[0]]} and ${SHORT[ranked.order[1]]} are within ${Math.round(closeShare * 100)}% of each other here, so a different local input could swap them.`;
  return { ...ranked, lead: ranked.lead ? `${ranked.lead} ${close}` : close };
}

/** Whether "all five together" is less than the sum as the page counts it: the overlap the package removes reaches one permit. */
export function overlapShows(c: Combined): boolean {
  return Math.round(c.overlap_removed.mid) > 0;
}

/** The package line's second sentence: what each reform adds to it at the middle, in the chart's order. */
export function contributionText(c: Combined, order: ScenarioName[]): string {
  const signed = (n: number) => `${Math.round(n) > 0 ? '+' : Math.round(n) < 0 ? '−' : ''}${fmtCount(Math.abs(n))}`;
  return `What each reform adds to it (all five less the other four): ${order.map((n) => `${SHORT[n]} ${signed(c.contribution.mid[n])}`).join(', ')}.`;
}

/** The fees page's line on the fee receipts the cut gives up (the engine's fee_revenue), under the challenge's assumptions. */
export function feeRevenueText(fr: { dollars: number; per_extra_permit: number | null }, fee: number, cut: number, years: number[]): string {
  const money = (d: number) => (d >= 1e9 ? `$${(d / 1e9).toFixed(1)} billion` : `$${fmtCount(d / 1e6)} million`);
  const per = fr.per_extra_permit === null ? '' : `, about $${fmtCount(Math.round(fr.per_extra_permit / 1000) * 1000)} per extra permit`;
  return (
    `If every home paid $${fmtCount(fee)} in fees before the cut and $${fmtCount(fee * (1 - cut))} after it, the cut would give up about ` +
    `${money(fr.dollars)} in fee receipts over ${years[0]}-${years[years.length - 1]}${per}. ` +
    'Most of that is on homes that would be built anyway, and real fees and exemptions would change it.'
  );
}

/** The range under a bar; once the reader changes something that moves it, the low and high stay the published ones and say so. */
export function rangeText(v: ScenarioView): string {
  return `${v.adjusted.exactness === 'unchanged' ? '' : 'published range '}${fmtCount(v.increment.low)} to ${fmtCount(v.increment.high)}`;
}

/**
 * The fee reform's row under its bar (null for any other reform): the fee and cut the bar shows (the
 * reader's when the bar shows a value computed from them, else the register's), what the estimate rests
 * on, and the 2019 survey's average impact fee from the register for comparison.
 */
export function feeLine(v: ScenarioView, register: Record<string, RegisterValues>, settings: Settings): string | null {
  if (v.name !== 'fees') return null;
  const yours = shownMid(v) !== v.increment.mid;
  const [fee, cut] = ['total_fee_per_unit', 'fee_cut_share'].map((id) => {
    const c = yours ? settings[id] : undefined;
    return Number(c === undefined ? register[id].mid : 'level' in c ? register[id][c.level] : c.value);
  });
  return (
    `Suppose fees fell from $${fmtCount(fee)} to $${fmtCount(fee * (1 - cut))} per home. We use that starting fee for every state. ` +
    'The estimate depends most on how many more homes builders would plan at the lower cost. ' +
    `For comparison, impact fees alone averaged $${fmtCount(Number(register.actual_fee_per_unit.mid))} per home where towns charged them in 2019 (Duncan Associates' national survey).`
  );
}

/**
 * The fees page's real-fee sentence: the 2019 survey's average for this state and how many places it covers, or the
 * national average where the survey has no places here. `fee` is the amount the page's link reruns the estimate at.
 */
export function surveyFee(survey: FeeSurvey, state: string, stateName: string): { fee: number; text: string } {
  const s = survey.states[state];
  const tail = " Places with no fees aren't in that average.";
  if (!s) {
    const n = survey.national;
    return { fee: n.fee, text: `For comparison, a 2019 national survey has no ${stateName} places; the ${fmtCount(n.places)} places it covers that charge impact fees averaged $${fmtCount(n.fee)} a home.${tail}` };
  }
  const who = s.places === 1 ? `the one ${stateName} place that charges impact fees charged` : `the ${s.places} ${stateName} places that charge impact fees averaged`;
  return { fee: s.fee, text: `For comparison, in a 2019 national survey ${who} $${fmtCount(s.fee)} a home.${tail}` };
}

/** The 2026 state test for one state: the frozen prediction and the simplest comparison, 2026 equals 2025 (the county totals plus the permits with no county). */
export function sameAsLastYear(r: Results, frozen: LMH, stateName: string): string {
  const last = r.baseline.county.reduce((t, c) => t + (c.recent_annual['2025'] ?? 0), r.baseline.unassigned.recent_annual?.['2025'] ?? 0);
  return (
    `For ${stateName} the frozen 2026 prediction is ${fmtCount(frozen.mid)} permits (${fmtCount(frozen.low)} to ${fmtCount(frozen.high)}). ` +
    `The simplest comparison, 2026 equals 2025, gives ${fmtCount(last)}. Neither is scored until the Census publishes the 2026 total.`
  );
}

/** The year chart's caption, only when the years shown differ (a reform with no phase-in has equal years). */
export function yearsNote(mid: number[]): string | undefined {
  return new Set(mid.map(fmtCount)).size > 1
    ? 'The years are unequal because activity builds up after a law passes; no per-year average is shown.'
    : undefined;
}

export function registerLookup(entries: RegisterValues[]): Record<string, RegisterValues> {
  return Object.fromEntries(entries.map((e) => [e.id, e]));
}

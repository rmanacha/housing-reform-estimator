// Fixed site text that is not a model result (edit freely; numbers never live here).
export const REPO_URL = 'https://github.com/rmanacha/housing-reform-estimator';
export const SITE_URL = 'https://rmanacha.github.io/housing-reform-estimator/';
export const doc = (path: string) => `${REPO_URL}/blob/main/${path}`;

export const TEAM = [
  { name: 'Rishabh Manacha', role: 'Team Leader; Policy & Evaluation Strategy Lead', org: 'Community Solutions' },
  { name: 'Adam Ruege', role: 'Principal, Policy & Evaluation', org: 'Community Solutions' },
  { name: 'Maxine Webster', role: 'Manager, Strategic Partnerships', org: 'Community Solutions' },
];
// Test counts shown on the About page; scripts/check_submission.py fails when they differ from a run.
export const TEST_COUNTS = { python: 360, web: 71 };

export const DOCS = [
  { label: 'README and the command contract', path: 'README.md' },
  { label: 'Model and assumptions overview', path: 'docs/MODEL_AND_ASSUMPTIONS.md' },
  { label: 'Policy scenario comparison', path: 'docs/POLICY_SCENARIO_COMPARISON.md' },
  { label: 'Data provenance', path: 'docs/DATA_PROVENANCE.md' },
  { label: 'Disclosures (AI tools, services, licences)', path: 'docs/DISCLOSURES.md' },
  { label: 'Judge guide: where each part of the challenge is answered', path: 'docs/JUDGE_GUIDE.md' },
  { label: 'Current law: how a state law becomes a strength', path: 'docs/methods/current_law.md' },
  { label: 'Validation ledger: every check, hits and misses', path: 'docs/evidence/validation.md' },
  { label: 'How this website works', path: 'docs/methods/ui.md' },
  { label: 'The results bundle the website reads', path: 'docs/methods/results_schema.md' },
  { label: 'Baseline backtest evidence', path: 'docs/evidence/baseline_backtest.md' },
  { label: 'Glossary', path: 'docs/GLOSSARY.md' },
  { label: 'Licence (Apache-2.0)', path: 'LICENSE' },
];

// The three limits the state page and the landing both list, in the state page's words.
export const THREE_LIMITS = [
  'Which towns will build.',
  'How likely any one number is. The low, middle and high show different assumptions; the model gives none of them a probability.',
  'What happens to prices, rents or who moves in.',
];

export const EXCLUDED_PARCELS =
  "Parcel counts replace the Census count of detached homes only where a county's parcel data agree with it within 30%: seven Utah counties (Utah Housing Unit Inventory) and Maricopa and Pinal counties in Arizona (county assessors). Only county totals are used; no parcel records, owner names or addresses. Every other county uses Census surveys (the American Community Survey and the 2020 Census). New Hampshire's statewide parcel records are not used.";

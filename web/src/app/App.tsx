import { useEffect } from 'react';
import { ViewProvider, SharedProvider, useShared, useView } from './context.tsx';
import { reveal, unknownPart, type Page } from '../lib/route.ts';
import { ExplorePage } from '../pages/Explore.tsx';
import { ScenarioPage } from '../pages/Scenario.tsx';
import { DataPage } from '../pages/Data.tsx';
import { MethodsPage } from '../pages/Methods.tsx';
import { ValidationPage } from '../pages/Validation.tsx';
import { AboutPage } from '../pages/About.tsx';
import { BriefPage } from '../pages/Brief.tsx';
import { Select } from '../components/ds/Select.tsx';
import { Tour } from '../components/Tour.tsx';

const NAV: Array<{ page: Page; label: string }> = [
  { page: 'explore', label: 'Explore' },
  { page: 'scenario', label: 'Reform Detail' },
  { page: 'data', label: 'Assumptions & Data' },
  { page: 'methods', label: 'Methods & Limits' },
  { page: 'validation', label: 'Validation' },
  { page: 'about', label: 'About' },
];

const TITLES: Record<Page, string> = {
  explore: 'Explore',
  scenario: 'Reform Detail',
  data: 'Assumptions & Data',
  methods: 'Methods & Limits',
  validation: 'Validation',
  about: 'About',
  brief: 'Printable brief',
};

// On the home page the Explore link has nowhere to go without a state, so it asks the page to point at its picker.
export const CHOOSE_STATE = 'hre:choose-state';

export function StatePicker() {
  const { index } = useShared();
  const { view, update } = useView();
  return (
    <Select
      className="state-picker state-picker--lg no-print"
      label="State"
      placeholder="Choose a state…"
      value={view.state ?? ''}
      options={index.states.map((s) => ({ value: s.state, label: s.name }))}
      onChange={(e) => update({ state: e.target.value || null }, { push: true })}
    />
  );
}

function Shell() {
  const { view, href, update } = useView();
  const { index } = useShared();
  const stateName = index.states.find((s) => s.state === view.state)?.name;
  // the landing, with no state: the Home link's and the lockup name's target; current only when no state is chosen
  const home = href({ page: 'explore', state: null });
  const onLanding = view.page === 'explore' && !view.state;
  // the state page and Assumptions & Data hold the picker in their banner; the landing has its own; a state
  // with no file keeps it in the bar
  const inBanner = (view.page === 'explore' || view.page === 'data') && stateName !== undefined;
  // read from the address bar on each render: the message goes once a choice on the page rewrites the link
  const unknown = unknownPart(window.location.hash);
  useEffect(() => {
    document.title = `${TITLES[view.page]}${stateName ? `: ${stateName}` : ''} · Housing Reform Estimator`;
  }, [view.page, stateName]);
  // `at=` names a section to scroll to (the reform page's "On this page" list, the state page's links into
  // Methods). The section may render after the state's results load, so watch until it exists, then drop
  // the parameter so the link is clean and the same jump works again.
  useEffect(() => {
    const id = view.at;
    if (!id) return;
    const find = () => {
      const el = document.getElementById(id);
      if (!el) return;
      watcher.disconnect();
      reveal(el);
      update({ at: null });
    };
    const watcher = new MutationObserver(find);
    watcher.observe(document.body, { childList: true, subtree: true });
    find();
    return () => watcher.disconnect();
  }, [view.at, update]);
  const page = (() => {
    switch (view.page) {
      case 'explore':
        return <ExplorePage />;
      case 'scenario':
        return <ScenarioPage />;
      case 'data':
        return <DataPage />;
      case 'methods':
        return <MethodsPage />;
      case 'validation':
        return <ValidationPage />;
      case 'about':
        return <AboutPage />;
      case 'brief':
        return <BriefPage />;
    }
  })();
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header no-print">
        <div className="site-header-inner">
          <div className="site-brand">
            <img className="site-wordmark" src={`${import.meta.env.BASE_URL}brand/cs-wordmark-sky.png`} alt="Community Solutions" width="1200" height="358" />
            <span className="site-hairline" aria-hidden="true" />
            <p className="site-title">
              <a href={home}>Housing Reform Estimator</a>
            </p>
          </div>
          <nav className="site-nav" aria-label="Pages">
            <ul>
              <li>
                <a href={home} aria-current={onLanding ? 'page' : undefined}>
                  Home
                </a>
              </li>
              {NAV.map((n) => (
                <li key={n.page}>
                  <a
                    href={href({ page: n.page })}
                    aria-current={view.page === n.page && !(n.page === 'explore' && onLanding) ? 'page' : undefined}
                    onClick={n.page === 'explore' && onLanding ? (e) => { e.preventDefault(); window.dispatchEvent(new Event(CHOOSE_STATE)); } : undefined}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      {!onLanding && !inBanner && (
        <div className="picker-bar no-print">
          <div className="picker-bar-inner">
            <StatePicker />
          </div>
        </div>
      )}
      <main id="main" tabIndex={-1}>
        {unknown && (
          <p className="note page-note" role="status">
            {unknown.kind === 'page'
              ? `There is no page called “${unknown.name}”, so this is the Explore page.`
              : `There is no reform called “${unknown.name}”, so this page shows ADUs by right.`}
          </p>
        )}
        {page}
      </main>
      <Tour />
    </>
  );
}

export function App() {
  return (
    <ViewProvider>
      <SharedProvider>
        <Shell />
      </SharedProvider>
    </ViewProvider>
  );
}

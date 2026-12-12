import { useEffect } from 'react';
import { ViewProvider, SharedProvider, useShared, useView } from './context.tsx';
import { unknownPart, type Page } from '../lib/route.ts';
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
  { page: 'scenario', label: 'Reform detail' },
  { page: 'data', label: 'Assumptions and data' },
  { page: 'methods', label: 'Methods and limits' },
  { page: 'validation', label: 'Validation' },
  { page: 'about', label: 'About' },
];

const TITLES: Record<Page, string> = {
  explore: 'Explore',
  scenario: 'Reform detail',
  data: 'Assumptions and data',
  methods: 'Methods and limits',
  validation: 'Validation',
  about: 'About',
  brief: 'Printable brief',
};

function StatePicker() {
  const { index } = useShared();
  const { view, update } = useView();
  return (
    <Select
      className="state-picker"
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
  // the landing, with no state: the house icon's and the lockup name's target; current only when no state is chosen
  const home = href({ page: 'explore', state: null });
  const onLanding = view.page === 'explore' && !view.state;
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
      el.scrollIntoView({ block: 'start' });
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
          {(view.page !== 'explore' || view.state) && <StatePicker />}
          <nav className="site-nav" aria-label="Pages">
            <ul>
              <li>
                <a className="nav-home" href={home} aria-label="Home" aria-current={onLanding ? 'page' : undefined}>
                  <svg className="nav-home-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
                    <path d="M3 11l9-8 9 8" />
                    <path d="M5 10v11h14V10" />
                    <path d="M10 21v-6h4v6" />
                  </svg>
                  <span className="sr-only">Home</span>
                </a>
              </li>
              {NAV.map((n) => (
                <li key={n.page}>
                  <a href={href({ page: n.page })} aria-current={view.page === n.page && !(n.page === 'explore' && onLanding) ? 'page' : undefined}>
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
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

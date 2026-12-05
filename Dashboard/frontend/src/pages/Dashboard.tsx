import { useEffect, useRef, useState } from 'react';
import { sampleCases } from '../fixtures/sampleCases';
import type { AnalysisCase, Verdict } from '../types/case';

const verdictLabels = { phishing: 'Phishing', suspicious: 'Suspicious', safe: 'Safe' };
type CaseFilter = 'flagged' | 'all' | Verdict;

const verdictOrder: Verdict[] = ['phishing', 'suspicious', 'safe'];
const latestCase = sampleCases[0];
const lastDay = Date.parse(latestCase.day);
const dayMs = 24 * 60 * 60 * 1000;
const dateLabel = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const timeLabel = new Intl.DateTimeFormat('en-US', {
  month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC', timeZoneName: 'short',
});

function countVerdicts(cases: AnalysisCase[]) {
  const counts = { phishing: 0, suspicious: 0, safe: 0 };
  for (const item of cases) counts[item.verdict] += 1;
  return counts;
}

function AnalysisChart({ days, cases }: { days: Date[]; cases: AnalysisCase[] }) {
  const daily = days.map((day) => {
    const key = day.toISOString().slice(0, 10);
    const results = cases.filter((item) => item.day === key);
    return { key, day, counts: countVerdicts(results), total: results.length };
  });
  const step = Math.max(1, Math.ceil(Math.max(...daily.map(({ total }) => total)) / 4));
  const scale = step * 4;

  return (
    <div className="trend">
      <div className="panel-heading">
        <div>
          <h3>Analysis by day</h3>
          <p>Emails by verdict</p>
        </div>
        <ul className="legend" aria-label="Chart legend">
          {verdictOrder.map((verdict) => <li key={verdict} className={verdict}>{verdictLabels[verdict]}</li>)}
        </ul>
      </div>
      <div className="plot">
        <div className="chart-axis" aria-hidden="true">
          {[4, 3, 2, 1, 0].map((tick) => <span key={tick}>{tick * step}</span>)}
        </div>
        <div className="chart" data-days={days.length} role="group" aria-label="Daily verdict counts">
          {daily.map(({ key, day, counts }) => {
            const date = dateLabel.format(day);
            const summary = verdictOrder.map((verdict) => `${verdictLabels[verdict]} ${counts[verdict]}`).join(', ');
            const label = `${date}: ${summary}`;

            return (
              <div key={key} className="chart-day" role="img" tabIndex={0} aria-label={label} title={label}>
                <div className="chart-bar" aria-hidden="true">
                  {verdictOrder.map((verdict) => (
                    <span key={verdict} className={`chart-segment ${verdict}`}
                      style={{ flexBasis: `${counts[verdict] / scale * 100}%` }} />
                  ))}
                </div>
                <span className="chart-date" aria-hidden="true">{days.length > 7 ? day.getUTCDate() : date}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function RiskScore({ item }: { item: AnalysisCase }) {
  return (
    <span className={`risk-score ${item.verdict}`}>
      <span>{`${item.risk}/100`}</span>
      <span className="risk-track" aria-hidden="true">
        <span className="risk-fill" style={{ width: `${item.risk}%` }} />
      </span>
    </span>
  );
}

function CaseDialog({ item, onClose }: { item: AnalysisCase | null; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (item && dialog.current && !dialog.current.open) dialog.current.showModal();
  }, [item]);

  return (
    <dialog ref={dialog} aria-labelledby="case-subject" aria-describedby="case-reason" onClose={onClose}>
      {item && (
        <>
          <div className="dialog-heading">
            <div>
              <span className="case-id">{item.id}</span>
              <h2 id="case-subject">{item.subject}</h2>
            </div>
            <form method="dialog"><button type="submit" autoFocus>Close</button></form>
          </div>
          <dl className="case-facts">
            <div><dt>Verdict</dt><dd><span className={`badge ${item.verdict}`}>{verdictLabels[item.verdict]}</span></dd></div>
            <div><dt>Risk score</dt><dd><RiskScore item={item} /></dd></div>
            <div><dt>Analyzed</dt><dd>{timeLabel.format(item.timestamp)}</dd></div>
          </dl>
          <div className={`reason-note ${item.verdict}`}>
            <h3>Top reason</h3>
            <p id="case-reason">{item.reason}</p>
          </div>
        </>
      )}
    </dialog>
  );
}

export default function Dashboard() {
  const [dayCount, setDayCount] = useState(7);
  const [filter, setFilter] = useState<CaseFilter>('flagged');
  const [selectedCase, setSelectedCase] = useState<AnalysisCase | null>(null);
  const casesHeading = useRef<HTMLHeadingElement>(null);
  const rangeStart = lastDay - (dayCount - 1) * dayMs;
  const days = Array.from({ length: dayCount }, (_, index) => new Date(rangeStart + index * dayMs));
  const casesInRange = sampleCases.filter((item) => item.timestamp.getTime() >= rangeStart);
  const counts = countVerdicts(casesInRange);
  const visibleCases = casesInRange.filter((item) => {
    if (filter === 'flagged') return item.verdict !== 'safe';
    return filter === 'all' || item.verdict === filter;
  });

  function viewAllCases() {
    setFilter('all');
    requestAnimationFrame(() => casesHeading.current?.focus());
  }

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar" id="top" tabIndex={-1}>
        <div className="shell topbar-inner">
          <a href="#top" className="brand"><span className="brand-mark" aria-hidden="true" />Phishing Spot</a>
          <nav className="section-links" aria-label="Dashboard sections">
            <a href="#activity-title">Activity</a>
            <a href="#cases-title">Cases</a>
          </nav>
          <span className="sample-label">Sample data</span>
        </div>
      </header>
      <main id="main" className="shell">
        <section className="intro" aria-labelledby="overview-title">
          <div>
            <h1 id="overview-title" tabIndex={-1}>Email analysis</h1>
            <p>Review analyzed emails and see why they were flagged.</p>
          </div>
          <button type="button" className="primary" onClick={viewAllCases}>View all cases</button>
        </section>

        <section aria-labelledby="activity-title">
          <div className="section-heading">
            <div>
              <h2 id="activity-title" tabIndex={-1}>Analysis activity</h2>
              <p>{dateLabel.format(rangeStart)} – {dateLabel.format(lastDay)}, {latestCase.timestamp.getUTCFullYear()}</p>
            </div>
            <label className="range">
              Date range
              <select value={dayCount} onChange={(event) => setDayCount(Number(event.target.value))}>
                <option value="7">Last 7 days</option>
                <option value="14">Last 14 days</option>
              </select>
            </label>
          </div>
          <div className="panel activity-panel">
            <dl className="metrics" aria-live="polite">
              <div className="metric"><dt>Total analyzed</dt><dd>{casesInRange.length}</dd></div>
              {verdictOrder.map((verdict) => (
                <div key={verdict} className="metric">
                  <dt>{verdictLabels[verdict]}</dt><dd className={verdict}>{counts[verdict]}</dd>
                </div>
              ))}
            </dl>
            <AnalysisChart days={days} cases={casesInRange} />
          </div>
        </section>

        <section className="panel cases" aria-labelledby="cases-title">
          <div className="panel-heading">
            <div>
              <h2 id="cases-title" ref={casesHeading} tabIndex={-1}>{filter === 'flagged' ? 'Flagged cases' : 'Cases'}</h2>
              <p aria-live="polite">{visibleCases.length} of {casesInRange.length} cases in this date range</p>
            </div>
            <label className="range">
              Verdict
              <select value={filter} onChange={(event) => setFilter(event.target.value as CaseFilter)}>
                <option value="flagged">Flagged only</option>
                <option value="all">All verdicts</option>
                {verdictOrder.map((verdict) => <option key={verdict} value={verdict}>{verdictLabels[verdict]}</option>)}
              </select>
            </label>
          </div>
          <div className="table-scroll" tabIndex={0} role="region" aria-labelledby="cases-title">
            <table>
              <thead>
                <tr>
                  <th scope="col">Email subject</th>
                  <th scope="col">Verdict</th>
                  <th scope="col">Risk score</th>
                  <th scope="col" className="case-date">Analyzed</th>
                  <th scope="col" className="case-reason">Top reason</th>
                </tr>
              </thead>
              <tbody>
                {visibleCases.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <button type="button" className="case-link" onClick={() => setSelectedCase(item)}>{item.subject}</button>
                      <span className="case-id">{item.id}</span>
                    </td>
                    <td><span className={`badge ${item.verdict}`}>{verdictLabels[item.verdict]}</span></td>
                    <td><RiskScore item={item} /></td>
                    <td className="case-date"><time dateTime={item.timestamp.toISOString()}>{timeLabel.format(item.timestamp)}</time></td>
                    <td className="case-reason">{item.reason}</td>
                  </tr>
                ))}
                {visibleCases.length === 0 && <tr><td colSpan={5}>No cases match this filter.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
        <footer>Latest sample analysis: {timeLabel.format(latestCase.timestamp)}</footer>
      </main>
      <CaseDialog item={selectedCase} onClose={() => setSelectedCase(null)} />
    </>
  );
}

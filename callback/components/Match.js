import { useMemo, useState } from 'react';
import { highlight, matchScore, verifyRequirements } from '@/lib/check';
import { atsScore } from '@/lib/ats';
import { Icon, Ring } from './ui';

const LABEL = { have: 'Got it', partial: 'Weak', missing: 'Missing' };

export default function Match({ s, go }) {
  const reqs = useMemo(() => verifyRequirements(s.resume, s.match.requirements).map((r, id) => ({ ...r, id })), [s.resume, s.match]);
  const parts = useMemo(() => highlight(s.resume, reqs), [s.resume, reqs]);
  const [filter, setFilter] = useState('all');
  const shown = new Set(parts.filter((p) => p.mark).map((p) => p.mark.id));
  const ats = s.match.ats ?? atsScore(s.resume, reqs.map((r) => r.keyword));
  const count = (k) => reqs.filter((r) => r.status === k).length;
  const list = filter === 'all' ? reqs : reqs.filter((r) => r.status === filter);

  function show(id) {
    const el = document.getElementById(`m${id}`);
    if (!el) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
    el.classList.remove('flash');
    void el.offsetWidth; // restarts the animation
    el.classList.add('flash');
  }

  return (
    <>
      <div className="cols">
        <section className="card scorecard match-score">
          <Ring value={matchScore(reqs)} label="Match score" />
          <div>
            <h2>Match score</h2>
            <p>{s.match.verdict}</p>
          </div>
        </section>
        <section className="card scorecard ats">
          <Ring value={ats.score} label="ATS score" />
          <div>
            <h2>ATS score</h2>
            <p>How screening software may read your resume. This is an estimate; each system differs.</p>
            <details>
              <summary>Layout checks: {ats.checks.filter((c) => c.ok).length} of {ats.checks.length} passed</summary>
              <ul className="checks">{ats.checks.map((c) => <li key={c.label} className={c.ok ? 'yes' : 'no'}><b>{c.ok ? 'Yes' : 'No'}</b> {c.label}{!c.ok && `. ${c.tip}`}</li>)}</ul>
            </details>
          </div>
        </section>
      </div>

      <section className="card keywords">
        <div><h3>Job words you use</h3><p>{ats.found.length ? ats.found.map((w) => <mark key={w} className="have">{w}</mark>) : <span className="sub">None yet</span>}</p></div>
        <div><h3>Job words not found</h3><p>{ats.missing.length ? ats.missing.map((w) => <mark key={w} className="missing">{w}</mark>) : <span className="sub">None</span>}</p></div>
        <p className="sub">Only add a word if it is true for you.</p>
      </section>

      <div className="split even">
        <section className="card">
          <div className="card-head">
            <h2>What they want</h2>
            <div className="tabs" role="group" aria-label="Filter requirements">
              {[['all', `All ${reqs.length}`], ['have', `Got it ${count('have')}`], ['partial', `Weak ${count('partial')}`], ['missing', `Missing ${count('missing')}`]].map(([k, label]) => (
                <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>
              ))}
            </div>
          </div>
          <ul className="list reqs">
            {list.map((r) => (
              <li key={r.id}>
                <mark className={r.status}>{LABEL[r.status]}</mark>
                <div>
                  <b>{r.need}</b>
                  <p>{r.unproven ? 'The AI thought you had this, but we could not find it in your resume. ' : ''}{r.tip}</p>
                  <p className="sub">
                    {r.must ? 'Must have' : 'Nice to have'}
                    {shown.has(r.id) && <> · <button className="link" onClick={() => show(r.id)}>Show in resume</button></>}
                  </p>
                </div>
              </li>
            ))}
            {list.length === 0 && <li><p className="sub">Nothing here.</p></li>}
          </ul>
        </section>
        <section className="card viewer">
          <h2>Your resume, as a recruiter reads it</h2>
          <div className="cv" tabIndex={0}>
            {parts.map((p, i) => (p.mark
              ? <mark key={i} id={`m${p.mark.id}`} className={p.mark.status} title={`${LABEL[p.mark.status]}: ${p.mark.need}`}>{p.text}</mark>
              : <span key={i}>{p.text}</span>))}
          </div>
        </section>
      </div>

      <div className="row-gap">
        <button className="btn primary" onClick={() => go('rewrite')}>Rewrite resume<Icon name="arrow" /></button>
        <button className="btn" onClick={() => go('interview')}>Practise interview</button>
      </div>
    </>
  );
}

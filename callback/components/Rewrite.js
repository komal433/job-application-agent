import { useMemo, useState } from 'react';
import { findQuote, inventedFacts, lostLevel, missingLines, overstated, verifyRequirements } from '@/lib/check';
import { atsScore } from '@/lib/ats';

// Each line is 'new', 'old' or 'out'. Anything the AI may have made up starts as 'old' or 'out'.
function review(resume, b, keywords) {
  const real = Boolean(findQuote(resume, b.before));
  const invented = inventedFacts(resume, b.after, keywords);
  const over = overstated(b.before, b.after);
  return { real, invented, over, start: !real ? 'out' : invented.length || over.length ? 'old' : 'new' };
}

export default function Rewrite({ s, patch, busy, error, rewrite, go }) {
  const [editing, setEditing] = useState('');
  const [copied, setCopied] = useState('');
  const lost = useMemo(() => (s.rewrite ? s.rewrite.lost ?? missingLines(s.resume, s.rewrite) : []), [s.resume, s.rewrite]);

  if (!s.rewrite) {
    return (
      <section className="card empty">
        <h2>Say the true things better</h2>
        <p>Each line is reworded for this job. You choose which to keep, and anything that is not in your resume gets flagged.</p>
        <button className="btn primary" disabled={!!busy} onClick={rewrite}>{busy === 'rewrite' ? 'Rewriting…' : 'Rewrite my resume'}</button>
        {error && <p className="error" role="alert">{error}</p>}
      </section>
    );
  }

  const r = s.rewrite;
  // Skills the job wants that the resume doesn't show: the AI must not slip these in.
  const keywords = verifyRequirements(s.resume, s.match.requirements).filter((x) => x.status === 'missing' || x.unproven).map((x) => x.keyword);
  const pick = (key, start) => s.choices[key] ?? start;
  const choose = (key, value) => patch((o) => ({ choices: { ...o.choices, [key]: value } }));
  const dropEdit = (key) => patch((o) => { const edits = { ...o.edits }; delete edits[key]; return { edits }; });

  const intro = ['headline', 'summary'].filter((k) => r[k]).map((k) => {
    const invented = inventedFacts(s.resume, r[k], keywords);
    const over = lostLevel(s.resume, r[k]);
    const role = s.match.role;
    if (role && findQuote(r[k], role) && !findQuote(s.resume, role)) over.push('a job title you have not held');
    return { k, invented, over, on: pick(k, invented.length || over.length ? 'out' : 'new') === 'new' };
  });
  const sections = r.sections.map((sec, i) => ({
    ...sec,
    items: sec.items.map((it, j) => ({
      ...it,
      odd: inventedFacts(s.resume, `${it.heading} ${it.meta}`),
      bullets: it.bullets.map((b, k) => {
        const key = `${i}.${j}.${k}`;
        const rev = review(s.resume, b, keywords);
        const mode = pick(key, rev.start);
        const text = mode === 'out' ? '' : s.edits[key] ?? (mode === 'new' ? b.after : b.before);
        return { ...b, ...rev, key, mode, text };
      }),
    })),
  }));
  const flags = [...intro, ...sections.flatMap((x) => x.items.flatMap((i) => i.bullets))].filter((b) => b.invented.length || b.over.length || b.real === false).length;

  function plain() {
    const lines = [r.name, r.contact, ...intro.filter((x) => x.on).map((x) => r[x.k])];
    for (const sec of sections) {
      lines.push('', sec.title.toUpperCase());
      for (const it of sec.items) {
        const head = [it.heading, it.meta].filter(Boolean).join(', ');
        if (head) lines.push(head);
        for (const b of it.bullets) if (b.text) lines.push(it.heading ? `• ${b.text}` : b.text);
      }
    }
    return lines.join('\n');
  }

  const jobWords = s.match.requirements.map((x) => x.keyword);

  async function copy() {
    try { await navigator.clipboard.writeText(plain()); setCopied('Copied'); } catch { setCopied('Could not copy'); }
    setTimeout(() => setCopied(''), 2000);
  }

  function saveEdit(e, key) {
    e.preventDefault();
    const value = e.target.elements.line.value.trim();
    if (value) patch((o) => ({ edits: { ...o.edits, [key]: value } }));
    setEditing('');
  }

  return (
    <>
      <section className="card toolbar">
        <div>
          <p><b>{flags
            ? `${flags} ${flags === 1 ? 'line claims' : 'lines claim'} more than your resume says, so we left the AI's version out.`
            : 'Read every line before you send it.'}</b></p>
          <p className="sub">ATS score: {atsScore(s.resume, jobWords).score} before, {atsScore(plain(), jobWords).score} with these choices</p>
        </div>
        <div className="row-gap">
          <button className="btn" aria-live="polite" onClick={copy}>{copied || 'Copy text'}</button>
          <button className="btn primary" onClick={() => window.print()}>Save as PDF</button>
        </div>
      </section>

      <article className="card resume">
        <header><h2>{r.name}</h2><p>{r.contact}</p></header>
        {intro.map(({ k, invented, over, on }) => (
          <div key={k} className={on ? k : `${k} gone`}>
            <p>{r[k]}</p>
            <p className="tools">
              {invented.length > 0 && <mark className="missing">Not in your resume: {invented.join(', ')}</mark>}
              {over.length > 0 && <mark className="missing">Overstated: {over.join(', ')}</mark>}
              <button className="link" onClick={() => choose(k, on ? 'out' : 'new')}>{on ? 'Leave out' : 'Add back'}</button>
            </p>
          </div>
        ))}
        {sections.map((sec, i) => (
          <section key={i}>
            <h3>{sec.title}</h3>
            {sec.items.map((it, j) => (
              <div key={j} className="item">
                {(it.heading || it.meta) && <p className="head"><b>{it.heading}</b><span>{it.meta}</span></p>}
                {it.odd.length > 0 && <p className="tools"><mark className="missing">Check this: {it.odd.join(', ')}</mark></p>}
                <ul className={it.heading ? '' : 'flat'}>
                  {it.bullets.map((b) => {
                    const changed = b.before !== b.after;
                    return (
                      <li key={b.key} className={b.mode === 'out' ? 'gone' : ''}>
                        {editing === b.key ? (
                          <form onSubmit={(e) => saveEdit(e, b.key)}>
                            <textarea name="line" className="line" defaultValue={b.text} autoFocus aria-label="Edit line" />
                            <button className="btn">Done</button>
                          </form>
                        ) : <p>{b.text || b.after}</p>}
                        <p className="tools">
                          {b.invented.length > 0 && <mark className="missing">AI added: {b.invented.join(', ')}</mark>}
                          {b.over.length > 0 && <mark className="missing">Overstated: {b.over.join(', ')}</mark>}
                          {!b.real && <mark className="missing">This line is not in your resume</mark>}
                          {b.mode === 'new' && changed && <span>Before: {b.before}{b.why && ` (${b.why.replace(/\.$/, '')})`}</span>}
                          {b.mode === 'old' && changed && <span>AI wrote: {b.after}</span>}
                          {b.real && changed && b.mode !== 'out' && (
                            <button className="link" onClick={() => { dropEdit(b.key); choose(b.key, b.mode === 'new' ? 'old' : 'new'); }}>{b.mode === 'new' ? 'Use mine' : 'Use the new one'}</button>
                          )}
                          {b.mode !== 'out' && <button className="link" onClick={() => setEditing(b.key)}>Edit</button>}
                          <button className="link" onClick={() => choose(b.key, b.mode !== 'out' ? 'out' : b.start === 'out' ? 'new' : b.start)}>
                            {b.mode !== 'out' ? 'Leave out' : b.real ? 'Add back' : 'Add it anyway'}
                          </button>
                        </p>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        ))}
      </article>

      {lost.length > 0 && (
        <details className="card lost">
          <summary>Lines from your old resume that are not here ({lost.length})</summary>
          <ul>{lost.map((l, i) => <li key={i}>{l}</li>)}</ul>
        </details>
      )}
      <div className="row-gap noprint">
        <button className="btn" onClick={() => go('interview')}>Practise interview</button>
      </div>
    </>
  );
}

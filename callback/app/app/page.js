'use client';
// The workspace: sidebar, top bar and one view at a time.
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { askAI, getStatus } from '@/components/api';
import { Icon, Logo } from '@/components/ui';
import Overview from '@/components/Overview';
import Add from '@/components/Add';
import Match from '@/components/Match';
import Rewrite from '@/components/Rewrite';
import Interview from '@/components/Interview';
import { SAMPLE } from '@/lib/sample';

const EMPTY = { step: 'overview', resume: '', job: '', lang: 'English', match: null, rewrite: null, choices: {}, edits: {}, takes: {}, q: 0, sample: false };
const STALE = { match: null, rewrite: null, choices: {}, edits: {}, takes: {}, q: 0, sample: false };
const NAV = [
  ['overview', 'Overview', 'home'],
  ['add', 'Documents', 'file'],
  ['match', 'Match & ATS', 'target'],
  ['rewrite', 'Resume rewrite', 'pen'],
  ['interview', 'Mock interview', 'chat'],
];
const KEY = 'callback-1';

export default function Workspace() {
  const [s, setS] = useState(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [status, setStatus] = useState(null);
  const session = useRef(0); // lets us ignore a reply that arrives after the inputs changed
  const started = useRef(false);

  const refresh = () => getStatus().then(setStatus).catch(() => {});
  const asSample = () => ({ ...EMPTY, ...SAMPLE, sample: true, step: 'overview' });

  useEffect(() => {
    if (started.current) return; // in development React runs this twice, which would undo ?sample=1
    started.current = true;
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(KEY)); } catch {}
    let next = saved ? { ...EMPTY, ...saved } : EMPTY;
    if (new URLSearchParams(window.location.search).has('sample')) {
      const mine = (next.resume || next.job) && !next.sample;
      if (!mine || window.confirm('Replace your saved work with the sample?')) next = asSample();
      window.history.replaceState(null, '', '/app');
    }
    setS(next);
    setLoaded(true);
    refresh();
  }, []);
  useEffect(() => {
    if (loaded) try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
  }, [s, loaded]);

  const patch = (p) => setS((old) => ({ ...old, ...(typeof p === 'function' ? p(old) : p) }));
  const go = (step) => { setError(''); patch({ step }); window.scrollTo(0, 0); };

  async function run(action, extra, done) {
    if (busy) return;
    setError('');
    setBusy(action);
    const id = session.current;
    try {
      const out = await askAI(action, { resume: s.resume, job: s.job, lang: s.lang, ...extra });
      if (id === session.current) done(out);
    } catch (e) {
      if (id === session.current) setError(e.message);
    } finally {
      setBusy('');
      refresh();
    }
  }

  const compare = () => run('match', {}, (match) => { patch({ ...STALE, match, step: 'match' }); window.scrollTo(0, 0); });
  const rewrite = () => run('rewrite', {}, (r) => patch({ rewrite: r, choices: {}, edits: {} }));
  const answer = (q, text, then) => run('answer', { question: s.match.questions[q].q, answer: text }, (result) => {
    patch((old) => ({ takes: { ...old.takes, [q]: [...(old.takes[q] || []), { answer: text, result }] } }));
    then();
  });
  const sample = () => { session.current++; setError(''); setS(asSample()); window.scrollTo(0, 0); };
  const clear = () => { session.current++; setError(''); setS({ ...EMPTY, step: 'add' }); window.scrollTo(0, 0); };
  const reset = () => { if (s.sample || window.confirm('Clear your resume, the job post and all your practice?')) clear(); };
  // Editing the resume or job makes old results stale, so they are cleared.
  const edit = (p) => { session.current++; patch({ ...p, ...STALE }); };

  const step = s.step !== 'overview' && s.step !== 'add' && !s.match ? 'add' : s.step;
  const title = NAV.find(([id]) => id === step)?.[1];
  const left = status ? Math.max(0, status.cap - status.used) : 0;
  const props = { s, patch, go, busy, error };

  return (
    <div className="shell">
      <aside className="side">
        <Link href="/" aria-label="Callback home"><Logo /></Link>
        <nav aria-label="Workspace">
          {NAV.map(([id, label, icon]) => (
            <button key={id} aria-current={step === id ? 'page' : undefined} disabled={!['overview', 'add'].includes(id) && !s.match} onClick={() => go(id)}>
              <Icon name={icon} />{label}
            </button>
          ))}
        </nav>
        {status && (
          <div className="usage">
            {status.fake ? <p>Test mode: replies are not real.</p> : (
              <>
                <p><b>{left}</b> of {status.cap} AI calls left today</p>
                <div className="meter"><i style={{ width: `${status.cap ? (left / status.cap) * 100 : 0}%` }} /></div>
              </>
            )}
          </div>
        )}
      </aside>

      <div className="body">
        <header className="topbar">
          <h1>{title}</h1>
          {s.match?.role && <span className="chip">{[s.match.role, s.match.company].filter(Boolean).join(', ')}</span>}
          {(s.resume || s.job) && <button className="btn ghost" onClick={reset}>Start over</button>}
        </header>
        {s.sample && <p className="strip">You are viewing a made-up candidate. <button className="link" onClick={clear}>Use my own resume</button></p>}
        {status && !status.ready && !s.sample && <p className="strip">No Gemini key yet, so analysis is off. The sample works without one.</p>}
        <main className="content">
          {!loaded ? null
            : step === 'overview' ? <Overview {...props} sample={sample} />
            : step === 'add' ? <Add {...props} edit={edit} compare={compare} sample={sample} />
            : step === 'match' ? <Match {...props} />
            : step === 'rewrite' ? <Rewrite {...props} rewrite={rewrite} />
            : <Interview {...props} answer={answer} />}
        </main>
      </div>
    </div>
  );
}

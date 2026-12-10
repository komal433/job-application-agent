import { useEffect, useRef, useState } from 'react';
import { Icon, Marks } from './ui';

const VOICE = { English: 'en-IN', Hinglish: 'en-IN', Hindi: 'hi-IN' };

export default function Interview({ s, patch, busy, error, answer }) {
  const qs = s.match.questions;
  const q = Math.min(s.q, qs.length - 1);
  const takes = s.takes[q] || [];
  const [view, setView] = useState(takes.length - 1); // which try is on show; past the end = writing a new one
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [can, setCan] = useState({ hear: false, speak: false });
  const rec = useRef(null);

  const best = (i) => Math.max(0, ...(s.takes[i] || []).map((t) => t.result.score));
  const done = qs.every((_, i) => s.takes[i]?.length);

  const hush = () => {
    rec.current?.abort();
    rec.current = null;
    setListening(false);
    window.speechSynthesis?.cancel();
  };
  useEffect(() => {
    setCan({ hear: Boolean(window.SpeechRecognition || window.webkitSpeechRecognition), speak: 'speechSynthesis' in window });
    return hush;
  }, []);

  function open(i) { hush(); patch({ q: i }); setText(''); setVoiceError(''); setView((s.takes[i] || []).length - 1); }
  function retry() { setText(takes.at(-1)?.answer || ''); setView(takes.length); }
  function submit(e) {
    e.preventDefault();
    hush();
    answer(q, text.trim(), () => { setText(''); setView(takes.length); });
  }
  function speak() {
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(qs[q].q);
    u.lang = VOICE[s.lang];
    window.speechSynthesis.speak(u);
  }
  function listen() {
    if (listening) { rec.current?.stop(); return; }
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const r = new Recognition();
    const before = text ? `${text.trim()} ` : '';
    r.lang = VOICE[s.lang];
    r.continuous = true;
    r.interimResults = true;
    r.onresult = (ev) => { if (rec.current === r) setText((before + [...ev.results].map((x) => x[0].transcript.trim()).join(' ')).slice(0, 2000)); };
    r.onerror = (ev) => {
      if (ev.error === 'aborted' || ev.error === 'no-speech') return;
      setVoiceError(ev.error === 'not-allowed' ? 'Allow the microphone in your browser, then try again.' : 'Voice typing stopped. You can type instead.');
    };
    r.onend = () => { if (rec.current === r) { rec.current = null; setListening(false); } };
    rec.current = r;
    setVoiceError('');
    setListening(true);
    r.start();
  }

  const writing = view < 0 || view >= takes.length;
  const t = writing ? null : takes[view];
  const thinking = busy === 'answer';
  const next = qs.findIndex((_, i) => i !== q && !s.takes[i]?.length);
  const good = t && t.result.score >= 4;

  return (
    <>
      <nav className="qs" aria-label="Questions">
        {qs.map((_, i) => (
          <button key={i} aria-current={i === q ? 'true' : undefined} disabled={thinking} onClick={() => open(i)}>
            Question {i + 1}{best(i) > 0 && <Marks n={best(i)} />}
          </button>
        ))}
      </nav>
      <div className="split even talk">
        <section className="card">
          <h2 className="question">{qs[q].q}</h2>
          {can.speak && <button className="link" onClick={speak}>Hear it</button>}
          {takes.length > 0 && (
            <div className="tries">
              {takes.map((x, i) => <button key={i} aria-pressed={view === i} disabled={thinking} onClick={() => { hush(); setView(i); }}>Try {i + 1}<Marks n={x.result.score} /></button>)}
              {writing && <button aria-pressed="true">Try {takes.length + 1}</button>}
            </div>
          )}
          {writing ? (
            <form onSubmit={submit}>
              <textarea className="say" maxLength={2000} aria-label="Your answer" value={text} onChange={(e) => setText(e.target.value)} placeholder="Answer as if they are sitting across from you" disabled={thinking} />
              <div className="row-gap">
                <button className="btn primary" disabled={text.trim().length < 10 || !!busy}>{thinking ? 'They are thinking…' : 'Submit answer'}</button>
                {can.hear && <button type="button" className="btn mic" aria-pressed={listening} disabled={thinking} onClick={listen}><Icon name="mic" />{listening ? 'Stop listening' : 'Speak instead'}</button>}
              </div>
              {voiceError && <p className="error" role="alert">{voiceError}</p>}
              {error && <p className="error" role="alert">{error}</p>}
            </form>
          ) : (
            <>
              <blockquote>{t.answer}</blockquote>
              <div className="row-gap">
                <button className={`btn ${good ? '' : 'primary'}`} onClick={retry}>Rewind and try again</button>
                {next >= 0 && <button className={`btn ${good ? 'primary' : ''}`} onClick={() => open(next)}>Next question</button>}
              </div>
            </>
          )}
        </section>
        <aside className="card mind" aria-live="polite">
          <h2>What they are thinking</h2>
          {t ? (
            <>
              <p className="thought" key={`${q}.${view}`}>{t.result.thought}</p>
              <p className="rated"><Marks n={t.result.score} /> {t.result.score} out of 5</p>
              {t.result.worked && <><h3>What worked</h3><p>{t.result.worked}</p></>}
              {t.result.fix && <><h3>Change this</h3><p>{t.result.fix}</p></>}
              {t.result.example && (
                <details>
                  <summary>See a stronger answer</summary>
                  <p>{t.result.example}</p>
                  {t.result.check?.length > 0 && <p><mark className="missing">Only say these if true: {t.result.check.join(', ')}</mark></p>}
                </details>
              )}
            </>
          ) : <p className="thought wait">{thinking ? 'Hmm…' : "Answer, and you will read their mind here."}</p>}
        </aside>
      </div>
      {done && (
        <section className="card sheet">
          <div className="card-head">
            <h2>Read this before the real one</h2>
            <button className="btn noprint" onClick={() => window.print()}>Print this</button>
          </div>
          <ul className="list">
            {qs.map((x, i) => {
              const top = s.takes[i].reduce((a, b) => (b.result.score > a.result.score ? b : a));
              return (
                <li key={i}>
                  <Marks n={top.result.score} />
                  <div>
                    <b>{x.q}</b>
                    {x.why && <p className="sub">They are really checking: {x.why}</p>}
                    <p>{top.result.fix}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

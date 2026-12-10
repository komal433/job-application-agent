import { useState } from 'react';
import { readFile } from './api';
import { Icon } from './ui';

export default function Add({ s, patch, go, busy, error, edit, compare, sample }) {
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState('');
  const [drag, setDrag] = useState(false);

  async function take(file) {
    if (!file || reading) return;
    setFileError('');
    setReading(true);
    try { edit({ resume: (await readFile(file)).text }); } catch (e) { setFileError(e.message); }
    finally { setReading(false); }
  }
  const hasResume = s.resume.trim().length >= 100;
  const hasJob = s.job.trim().length >= 80;
  const setLang = (lang) => (s.match ? edit({ lang }) : patch({ lang }));

  return (
    <>
      <div className="cols">
        <section
          className={`card doc ${drag ? 'drag' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => { e.preventDefault(); setDrag(false); take(e.dataTransfer.files[0]); }}
        >
          <div className="card-head">
            <label htmlFor="resume">Your resume</label>
            <label className={`btn file ${reading ? 'off' : ''}`}>
              <Icon name="upload" />{reading ? 'Reading…' : 'Upload PDF or Word'}
              <input type="file" accept=".pdf,.docx,.txt" disabled={reading} onChange={(e) => { take(e.target.files[0]); e.target.value = ''; }} />
            </label>
          </div>
          {fileError && <p className="error" role="alert">{fileError}</p>}
          <textarea id="resume" maxLength={12000} value={s.resume} onChange={(e) => edit({ resume: e.target.value })} placeholder="Drop a file here, or paste your resume" />
          <p className="count">{s.resume.length.toLocaleString()} / 12,000</p>
        </section>
        <section className="card doc">
          <div className="card-head"><label htmlFor="job">The job post</label></div>
          <textarea id="job" maxLength={8000} value={s.job} onChange={(e) => edit({ job: e.target.value })} placeholder="Paste the full job description" />
          <p className="count">{s.job.length.toLocaleString()} / 8,000</p>
        </section>
      </div>

      <div className="card actionbar">
        <fieldset className="seg">
          <legend>Interview language</legend>
          {['English', 'Hindi', 'Hinglish'].map((l) => (
            <label key={l}><input type="radio" name="lang" checked={s.lang === l} onChange={() => setLang(l)} /><span>{l}</span></label>
          ))}
        </fieldset>
        {!s.resume && !s.job && <button className="btn ghost" onClick={sample}>Try the sample</button>}
        {s.match
          ? <button className="btn primary" onClick={() => go('match')}>See my results</button>
          : <button className="btn primary run" disabled={!hasResume || !hasJob || !!busy} onClick={compare}>{busy ? 'Analysing…' : 'Run analysis'}</button>}
      </div>
      {!s.match && !(hasResume && hasJob) && (s.resume || s.job) && <p className="sub">{!hasResume ? 'Add a bit more of your resume.' : 'Paste the full job post.'}</p>}
      {busy === 'match' && <p className="progress" role="status">Checking input, comparing with Gemini, verifying claims, scoring…</p>}
      {error && <p className="error" role="alert">{error}</p>}
    </>
  );
}

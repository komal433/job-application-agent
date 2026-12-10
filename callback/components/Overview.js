import { matchScore, verifyRequirements } from '@/lib/check';
import { atsScore } from '@/lib/ats';
import { Icon, Ring } from './ui';

export default function Overview({ s, go, sample }) {
  if (!s.match) {
    return (
      <section className="card empty">
        <h2>Start a new application</h2>
        <p>Add your resume and a job post. You will get a match score, an ATS score, a rewrite and a mock interview.</p>
        <div className="row-gap">
          <button className="btn primary" onClick={() => go('add')}><Icon name="upload" />Add documents</button>
          <button className="btn" onClick={sample}>Try the sample</button>
        </div>
      </section>
    );
  }

  const reqs = verifyRequirements(s.resume, s.match.requirements);
  const ats = s.match.ats ?? atsScore(s.resume, reqs.map((r) => r.keyword));
  const total = s.match.questions.length;
  const answered = Object.values(s.takes).filter((t) => t.length);
  const average = answered.length ? answered.reduce((sum, t) => sum + Math.max(...t.map((x) => x.result.score)), 0) / answered.length : 0;
  const gaps = reqs.filter((r) => r.status !== 'have').sort((a, b) => Number(b.must) - Number(a.must));
  const next = !s.rewrite ? ['rewrite', 'Rewrite your resume', 'Reword each line for this job.']
    : answered.length < total ? ['interview', 'Practise the interview', `${total - answered.length} of ${total} questions left.`]
    : ['interview', 'Review your cheat sheet', 'Read it before the real interview.'];

  return (
    <>
      <div className="stats">
        <button className="card stat" onClick={() => go('match')}>
          <Ring value={matchScore(reqs)} label="Match score" size={76} />
          <span><b>Match score</b>How well you fit the job</span>
        </button>
        <button className="card stat" onClick={() => go('match')}>
          <Ring value={ats.score} label="ATS score" size={76} />
          <span><b>ATS score</b>Estimate for screening software</span>
        </button>
        <button className="card stat" onClick={() => go('interview')}>
          <span className="big-num">{answered.length}<small>/{total}</small></span>
          <span><b>Questions practised</b>{answered.length ? `Average best: ${average.toFixed(1)} of 5` : 'Not started'}</span>
        </button>
      </div>

      <div className="split">
        <section className="card">
          <h2>Gaps to close</h2>
          {gaps.length === 0 ? <p className="sub">You meet every listed requirement.</p> : (
            <ul className="list">
              {gaps.map((r) => (
                <li key={r.need}>
                  <mark className={r.status}>{r.status === 'missing' ? 'Missing' : 'Weak'}</mark>
                  <div><b>{r.need}</b><p>{r.tip}</p></div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="stack">
          <section className="card next">
            <h2>Next step</h2>
            <p>{next[2]}</p>
            <button className="btn primary" onClick={() => go(next[0])}>{next[1]}<Icon name="arrow" /></button>
          </section>
          {s.match.steps?.length > 0 && (
            <section className="card">
              <h2>How this analysis ran</h2>
              <ol className="pipeline">{s.match.steps.map((x) => <li key={x}><Icon name="check" size={14} />{x}</li>)}</ol>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

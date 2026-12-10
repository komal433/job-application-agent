// The landing page.
import Link from 'next/link';
import { Icon, Logo, Marks, Ring } from '@/components/ui';
import './landing.css';

const FEATURES = [
  ['target', 'Match and ATS score', 'See which requirements you meet, which are weak, and which job words screening software will not find.'],
  ['pen', 'Honest rewrite', 'Every line reworded for the job. You accept, edit or reject each one, then save a PDF.'],
  ['chat', 'Mind-reading interview', 'After each answer you see what the interviewer thinks but would not say. Rewind and try again.'],
  ['shield', 'Checked by code', 'If the AI adds a skill or number that is not in your resume, it is flagged and left out.'],
];

const STEPS = [
  ['Add your documents', 'Upload a PDF or Word resume and paste the job post.'],
  ['Fix what is missing', 'Read your resume highlighted the way a recruiter sees it, then rewrite it.'],
  ['Practise out loud', 'Answer five questions in English, Hindi or Hinglish, by typing or speaking.'],
];

const FAQ = [
  ['Do I need an account?', 'No. Open the workspace and start. Your work is saved in your own browser.'],
  ['Where does my resume go?', 'It is sent to Google Gemini to produce your results. On the free Gemini plan Google may use it to improve its products, so you can leave out your phone number and address.'],
  ['Is the ATS score official?', 'No. Every company uses different software. Our score is an estimate based on job words and layout.'],
  ['Will it make things up for me?', 'It is told not to, and plain code checks its work. Read every line before you send it.'],
];

export default function Landing() {
  return (
    <div className="landing">
      <header className="lnav">
        <Link href="/" aria-label="Callback home"><Logo /></Link>
        <nav aria-label="Page">
          <a href="#features">Features</a>
          <a href="#how">How it works</a>
          <a href="#faq">Questions</a>
        </nav>
        <Link className="btn primary" href="/app">Open workspace</Link>
      </header>

      <main>
        <section className="lhero">
          <div>
            <h1>Get the call back.</h1>
            <p>Check your resume against the job, fix it without inventing anything, and rehearse the interview while reading the interviewer&apos;s mind.</p>
            <div className="cta">
              <Link className="btn primary big" href="/app">Start with your resume <Icon name="arrow" /></Link>
              <Link className="btn big" href="/app?sample=1">Try the sample</Link>
            </div>
            <p className="fine">No account needed. The sample uses no AI.</p>
          </div>
          <figure className="preview" aria-label="Example of the workspace">
            <div className="pv-card pv-score">
              <Ring value={64} label="Match score" size={92} />
              <div>
                <b>Junior Data Analyst</b>
                <span>3 met, 2 weak, 1 missing</span>
              </div>
            </div>
            <div className="pv-card pv-cv">
              <p>Made <mark className="have">monthly expense reports in Excel</mark></p>
              <p>Skills: Excel, Tally, <mark className="partial">basic SQL</mark></p>
              <p><mark className="missing">Power BI not found</mark></p>
            </div>
            <div className="pv-card pv-mind">
              <small>Interviewer is thinking</small>
              <p>&ldquo;Fast learner.&rdquo; Everyone says that.</p>
              <Marks n={2} />
            </div>
            <figcaption>Made-up example candidate</figcaption>
          </figure>
        </section>

        <section id="features" className="band">
          <h2>One workspace for one application</h2>
          <div className="grid4">
            {FEATURES.map(([icon, title, text]) => (
              <article key={title} className="card">
                <span className="tile"><Icon name={icon} size={20} /></span>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section id="how" className="band">
          <h2>How it works</h2>
          <ol className="how">
            {STEPS.map(([title, text]) => <li key={title}><h3>{title}</h3><p>{text}</p></li>)}
          </ol>
        </section>

        <section id="faq" className="band faq">
          <h2>Questions</h2>
          <div>
            {FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}
          </div>
        </section>

        <section className="closing">
          <h2>Your next application, checked before you send it.</h2>
          <Link className="btn primary big" href="/app">Open workspace</Link>
        </section>
      </main>

      <footer className="lfoot"><Logo /><p>Built with Next.js, LangChain, LangGraph and Google Gemini.</p></footer>
    </div>
  );
}

// An estimate of how resume-screening software (ATS) would see a resume. Plain code, no AI.
// Real systems differ, so treat it as a guide.
import { mentions } from './check.js';

const hasWord = (text, w) => mentions(text, w) || mentions(text, /s$/i.test(w) ? w.slice(0, -1) : `${w}s`);
const heading = (text, words) => new RegExp(`^\\s*(?:[a-z]+ ){0,2}(?:${words})\\b[^\\n]{0,25}$`, 'im').test(text);

export function atsScore(resume, keywords) {
  const words = [...new Map(keywords.map((k) => k.trim().replace(/\s+(experience|skills?|knowledge)$/i, '')).filter(Boolean).map((k) => [k.toLowerCase(), k])).values()];
  const found = words.filter((w) => hasWord(resume, w));
  const missing = words.filter((w) => !found.includes(w));
  const count = resume.split(/\s+/).filter(Boolean).length;
  const results = resume.split('\n').filter((l) => /^\s*[•\-*]/.test(l) && /\d/.test(l)).length;
  const checks = [
    { label: 'Email address', ok: /[^\s@]+@[^\s@]+\.[a-z]{2,}/i.test(resume), tip: 'Add your email at the top.' },
    { label: 'Phone number', ok: /(?:\+?\d[\s-]?){10,13}/.test(resume), tip: 'Fine to leave out here, but add it to the copy you send.' },
    { label: 'Experience or projects heading', ok: heading(resume, 'experience|employment|work history|projects?|internships?'), tip: 'Use a plain heading such as Experience or Projects.' },
    { label: 'Education heading', ok: heading(resume, 'education|qualifications?'), tip: 'Use a plain heading: Education.' },
    { label: 'Skills heading', ok: heading(resume, 'skills'), tip: 'List your tools under a Skills heading.' },
    { label: 'Dates', ok: /\b(19|20)\d{2}\b/.test(resume), tip: 'Show when each job or course happened.' },
    { label: 'Results with numbers', ok: results >= 2, tip: 'Put a true number in at least two bullet points.' },
    { label: 'Enough detail (150 to 1000 words)', ok: count >= 150 && count <= 1000, tip: `You have ${count} words.` },
  ];
  const format = checks.filter((c) => c.ok).length / checks.length;
  const score = Math.round(words.length ? (found.length / words.length) * 60 + format * 40 : format * 100);
  return { score, found, missing, checks };
}

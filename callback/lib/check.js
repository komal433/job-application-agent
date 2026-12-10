// Plain code (no AI) that checks what the AI claims about a resume.

function squash(text) {
  let out = '';
  const map = [];
  for (let i = 0; i < text.length; i++) {
    const c = text[i].toLowerCase();
    if (!/[\p{L}\p{N}\p{M}+#%]/u.test(c)) continue;
    // Some characters lowercase to two; keep the map aligned with the output.
    for (const unit of c) { out += unit; for (let k = 0; k < unit.length; k++) map.push(i); }
  }
  return { out, map };
}

/** Where a quote sits in the text, ignoring case, spacing and punctuation. */
export function findQuote(text, quote) {
  const q = squash(quote || '').out;
  if (q.length < 3) return null;
  const t = squash(text);
  const at = t.out.indexOf(q);
  if (at < 0) return null;
  return [t.map[at], t.map[at + q.length - 1] + 1];
}

const LEVEL = /\b(basic|beginner|familiar|learning)\b/i;

/** A "have" the resume does not back up, or backs up only at a basic level, becomes "partial". */
export function verifyRequirements(resume, reqs) {
  return reqs.map((r) => {
    const span = r.status === 'missing' ? null : findQuote(resume, r.quote);
    if (r.status !== 'missing' && !span) return { ...r, status: 'partial', unproven: true, quote: '', span: null };
    const basicOnly = r.status === 'have' && LEVEL.test(r.quote) && !LEVEL.test(r.need || '');
    return { ...r, status: basicOnly ? 'partial' : r.status, quote: r.status === 'missing' ? '' : r.quote, unproven: false, span };
  });
}

/** Must-haves count double. Computed here so the score is repeatable. */
export function matchScore(reqs) {
  const worth = { have: 1, partial: 0.5, missing: 0 };
  let got = 0, total = 0;
  for (const r of reqs) {
    const w = r.must ? 2 : 1;
    got += w * (worth[r.status] ?? 0);
    total += w;
  }
  return total ? Math.round((got / total) * 100) : 0;
}

const numbers = (s) => (s.match(/\d[\d,.]*/g) || []).map((n) => n.replace(/,/g, '').replace(/\.+$/, ''));

export function mentions(text, word) {
  const esc = word.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|[^\\p{L}\\p{N}])${esc}($|[^\\p{L}\\p{N}])`, 'iu').test(text);
}

/** Things in a rewritten line that the original resume never said. */
export function inventedFacts(resume, line, keywords = []) {
  const known = new Set(numbers(resume));
  const out = new Set(numbers(line).filter((n) => !known.has(n)));
  for (const k of keywords) if (k && mentions(line, k) && !mentions(resume, k)) out.add(k);
  return [...out];
}

/** Splits text into pieces so matched quotes can be highlighted. Overlaps: first wins. */
export function highlight(text, marks) {
  const sorted = marks.filter((m) => m.span).sort((a, b) => a.span[0] - b.span[0]);
  const parts = [];
  let pos = 0;
  for (const m of sorted) {
    const [s, e] = m.span;
    if (s < pos) continue;
    if (s > pos) parts.push({ text: text.slice(pos, s) });
    parts.push({ text: text.slice(s, e), mark: m });
    pos = e;
  }
  if (pos < text.length) parts.push({ text: text.slice(pos) });
  return parts;
}

/** Resume lines the rewrite dropped, so nothing disappears silently. */
export function missingLines(resume, rewrite) {
  const kept = squash([
    rewrite.name, rewrite.contact, rewrite.summary,
    ...rewrite.sections.flatMap((s) => [s.title, ...s.items.flatMap((i) => [i.heading, i.meta, ...i.bullets.flatMap((b) => [b.before, b.after])])]),
  ].join(' ')).out;
  return resume.split('\n').map((l) => l.trim()).filter((l) => {
    const q = squash(l).out;
    return q.length > 15 && !kept.includes(q);
  });
}

/** "basic SQL" in the source must not turn into plain or "strong" SQL. */
export function lostLevel(source, text) {
  const out = new Set();
  for (const [, level, skill] of source.matchAll(/\b(basic|beginner|familiar with|learning)\s+([\p{L}\p{N}+#]+)/giu)) {
    if (mentions(text, skill) && !new RegExp(level, 'i').test(text)) out.add(`dropped "${level.toLowerCase()}"`);
  }
  return [...out];
}

/** Ways a rewritten line claims a bigger part than the original did. */
export function overstated(before, after) {
  const out = new Set(lostLevel(before, after));
  const helper = before.match(/\b(helped|assisted|helping|assisting)\b/i);
  if (helper && !/\b(help|assist|support|contribut)/i.test(after)) out.add(`dropped "${helper[1].toLowerCase()}"`);
  for (const word of after.match(/\b(managed|led|headed|spearheaded|oversaw|directed|owned|supervised)\b/gi) || []) {
    if (!mentions(before, word)) out.add(`says "${word.toLowerCase()}"`);
  }
  return [...out];
}

/** Drops trailing parts of a date line that the resume doesn't have there, such as a borrowed city. */
export function trimMeta(resume, meta) {
  const parts = meta.split(',').map((p) => p.trim());
  while (parts.length > 1 && !findQuote(resume, parts.join(', '))) parts.pop();
  return parts.join(', ');
}

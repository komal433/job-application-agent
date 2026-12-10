// Builds the submission: real transcript, full code listing and zip. Run with: npm run package
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';

const root = process.cwd();
const OUT = 'submission';
fs.mkdirSync(OUT, { recursive: true });

// 1. Transcript, copied word for word from Claude Code's own log of this project.
const logs = path.join(os.homedir(), '.claude', 'projects', root.replace(/[^a-zA-Z0-9]/g, '-').replace(/^./, (c) => c.toLowerCase()));
if (fs.existsSync(logs)) {
  const rows = fs.readdirSync(logs).filter((f) => f.endsWith('.jsonl'))
    .flatMap((f) => fs.readFileSync(path.join(logs, f), 'utf8').split('\n').filter(Boolean).map((l) => { try { return JSON.parse(l); } catch { return {}; } }))
    .filter((r) => !r.isSidechain)
    .map((r, i) => ({ r, i })).sort((a, b) => (a.r.timestamp || '').localeCompare(b.r.timestamp || '') || a.i - b.i).map((x) => x.r);
  const textOf = (c) => (typeof c === 'string' ? c : (c || []).filter((x) => x.type === 'text').map((x) => x.text).join('\n\n'));
  const tidy = (t) => t.replace(/<(ide_\w+|system-reminder|local-command-[\w-]+|command-[\w-]+)>[\s\S]*?<\/\1>/g, '').trim();
  const quote = (t) => t.split('\n').map((l) => `> ${l}`).join('\n');
  const doc = [];
  let n = 0;
  let steps = [];
  const flush = () => { if (steps.length) doc.push(`<details><summary>${steps.length} work ${steps.length === 1 ? 'step' : 'steps'}</summary>\n\n${steps.map((s) => `- ${s}`).join('\n')}\n\n</details>`); steps = []; };
  const prompt = (t, when) => { flush(); n++; doc.push(`---\n\n## Prompt ${n}\n\n*${new Date(when).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}*\n\n${quote(t)}\n\n### Claude`); };
  for (const r of rows) {
    if (r.type === 'user' && r.origin?.kind === 'human') { const t = tidy(textOf(r.message.content)); if (t) prompt(t, r.timestamp); }
    else if (r.type === 'attachment' && r.attachment?.type === 'queued_command') { const t = tidy(textOf(r.attachment.prompt)); if (t) prompt(t, r.timestamp); }
    else if (r.type === 'user' && /^\[Request interrupted/.test(textOf(r.message?.content))) { flush(); doc.push('*(The user stopped Claude here.)*'); }
    else if (r.type === 'assistant') {
      for (const c of r.message.content) {
        if (c.type === 'text' && c.text.trim()) { flush(); doc.push(c.text.trim().replace(/^(#+) /gm, '##$1 ')); }
        if (c.type === 'tool_use') {
          const i = c.input || {};
          const file = i.file_path && path.relative(root, i.file_path).replace(/\\/g, '/');
          steps.push(i.description || (file ? `${c.name}: ${file.startsWith('..') ? path.basename(file) : file}` : i.url ? `Read ${i.url}` : c.name));
        }
      }
    }
  }
  flush();
  fs.writeFileSync(`${OUT}/TRANSCRIPT.md`, `# Conversation transcript\n\nThe real conversation that built Callback: ${n} prompts so far. Copied word for word from the Claude Code log, spelling included. Claude's actions are listed in short under "work steps". It stops at the moment this file was made.\n\n${doc.join('\n\n')}\n`);
  console.log(`Transcript: ${n} real prompts`);
} else console.log('No Claude Code log found here, so the transcript was left as it is.');

// 2. Everything that goes in. Anything not listed (the key, installed packages) stays out.
const KEEP = ['app', 'components', 'lib', 'test', 'scripts', 'submission', 'package.json', 'package-lock.json', 'next.config.mjs', 'jsconfig.json', '.env.example', '.gitignore', 'README.md', 'AGENTS.md'];
const files = [];
const walk = (p) => { if (fs.statSync(p).isDirectory()) fs.readdirSync(p).sort().forEach((f) => walk(`${p}/${f}`)); else files.push(p); };
KEEP.filter((p) => fs.existsSync(p)).forEach(walk);

// 3. All the code in one document, for forms that only take a document.
const code = files.filter((f) => /\.(js|mjs|css|svg)$/.test(f) || ['package.json', 'jsconfig.json', '.env.example'].includes(f));
fs.writeFileSync(`${OUT}/FULL_CODE.md`, `# Callback: all the code\n\n${code.map((f) => `## ${f}\n\n\`\`\`\`${path.extname(f).slice(1).replace('mjs', 'js')}\n${fs.readFileSync(f, 'utf8').trimEnd()}\n\`\`\`\``).join('\n\n')}\n`);
if (!files.includes(`${OUT}/FULL_CODE.md`)) files.push(`${OUT}/FULL_CODE.md`);
if (fs.existsSync(`${OUT}/TRANSCRIPT.md`) && !files.includes(`${OUT}/TRANSCRIPT.md`)) files.push(`${OUT}/TRANSCRIPT.md`);

// 4. Zip it, refusing if anything looks like a secret key.
const zip = new JSZip();
// The real values from .env.local, whatever format the key has.
const secrets = fs.existsSync('.env.local')
  ? fs.readFileSync('.env.local', 'utf8').split('\n').filter((l) => /KEY|SECRET|TOKEN/i.test(l.split('=')[0])).map((l) => l.slice(l.indexOf('=') + 1).trim().replace(/^["']|["']$/g, '')).filter((v) => v.length > 8)
  : [];
for (const f of files) {
  const data = fs.readFileSync(f);
  const text = data.toString('latin1');
  if (/AIza[0-9A-Za-z_-]{30,}/.test(text) || secrets.some((v) => text.includes(v))) throw new Error(`${f} seems to contain a secret key. Zip not made.`);
  zip.file(`callback/${f}`, data);
}
fs.writeFileSync('callback-submission.zip', await zip.generateAsync({ type: 'nodebuffer', compression: 'DEFLATE' }));
console.log(`Zip: ${files.length} files, ${Math.round(fs.statSync('callback-submission.zip').size / 1024)} KB, ${code.length} code files`);

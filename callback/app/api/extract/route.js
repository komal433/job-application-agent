// Reads text out of a resume file on this computer. No AI, so it's free.
export const runtime = 'nodejs';
const fail = (status, error) => Response.json({ error }, { status });

export async function POST(req) {
  const form = await req.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file === 'string') return fail(400, 'No file arrived. Try again.');
  if (file.size > 4 * 1024 * 1024) return fail(413, 'That file is over 4 MB. Try a smaller one.');
  const buf = new Uint8Array(await file.arrayBuffer());
  const name = file.name.toLowerCase();
  try {
    let text;
    if (name.endsWith('.pdf')) {
      const { extractText, getDocumentProxy } = await import('unpdf');
      const pdf = await getDocumentProxy(buf);
      text = (await extractText(pdf, { mergePages: false })).text.join('\n');
    } else if (name.endsWith('.docx')) {
      const mammoth = (await import('mammoth')).default;
      text = (await mammoth.extractRawText({ buffer: Buffer.from(buf) })).value;
    } else if (name.endsWith('.txt')) {
      text = new TextDecoder().decode(buf);
    } else return fail(415, 'Use a PDF, Word (.docx) or .txt file.');
    text = text.replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, 12000);
    if (text.length < 100) return fail(422, 'No readable text in that file. If it is a scan, paste the text instead.');
    return Response.json({ text });
  } catch (e) {
    console.error('extract', e.message);
    return fail(422, 'That file could not be read. Paste the text instead.');
  }
}

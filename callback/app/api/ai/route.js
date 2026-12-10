import { AppError } from '@/lib/gemini';
import { runPipeline } from '@/lib/pipeline';

export const maxDuration = 60;

export async function POST(req) {
  try {
    const body = await req.json().catch(() => { throw new AppError(400, 'That request was not readable.'); });
    return Response.json(await runPipeline(body?.action, body));
  } catch (e) {
    const known = e instanceof AppError;
    if (!known) console.error(e);
    return Response.json({ error: known ? e.message : 'Something broke on our side. Try again.' }, { status: known ? e.status : 500 });
  }
}

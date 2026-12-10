// The LangChain side: prompt -> Gemini -> strict JSON.
import { ChatGoogle } from '@langchain/google';
import { RunnableLambda } from '@langchain/core/runnables';
import { PROMPTS } from './prompts.js';

// The cheapest current Gemini model. There is no fallback to a pricier one on purpose.
export const MODEL = 'gemini-3.1-flash-lite';
export const fake = () => process.env.FAKE_AI === '1';
export const ready = () => fake() || Boolean(process.env.GEMINI_API_KEY?.trim());

export class AppError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

// Tests point this at a stand-in server so they never reach Google.
export const testHooks = { endpoint: undefined };

const strictJson = RunnableLambda.from((message) => {
  try {
    return JSON.parse(message.text);
  } catch {
    throw new AppError(502, 'Gemini sent back an incomplete answer. Try again; a shorter resume or job post can help.');
  }
});

export async function callGemini(action, variables) {
  const { prompt, schema, maxTokens } = PROMPTS[action];
  const model = new ChatGoogle({
    model: MODEL,
    apiKey: process.env.GEMINI_API_KEY.trim(),
    maxRetries: 0, // LangChain retries by default; a retry is a second bill
    maxOutputTokens: maxTokens,
    thinkingLevel: 'minimal',
    responseSchema: schema,
    ...(testHooks.endpoint && { endpoint: testHooks.endpoint }),
  });
  try {
    return await prompt.pipe(model).pipe(strictJson).invoke(variables, { signal: AbortSignal.timeout(55_000) });
  } catch (e) {
    if (e instanceof AppError) throw e;
    const code = e.statusCode ?? e.status ?? e.response?.status;
    const message = String(e.message);
    console.error('Gemini error', code, message.slice(0, 300));
    if (code === 429) throw new AppError(429, 'Gemini says you have hit its free limit. Wait a minute and try again.');
    if (code === 401 || code === 403 || /api key/i.test(message)) throw new AppError(502, 'Gemini rejected the key. Check GEMINI_API_KEY in .env.local.');
    throw new AppError(502, 'Gemini did not answer. Try again in a moment.');
  }
}

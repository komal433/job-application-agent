import { ready, fake } from '@/lib/gemini';
import { used, CAP } from '@/lib/usage';
export const dynamic = 'force-dynamic';
export const GET = () => Response.json({ ready: ready(), fake: fake(), used: used(), cap: CAP });

// API route /api/markets/rsi. The data logic lives in lib/marketrsi.ts, shared with the
// /api/markets/summary route.
import { sourceResponse } from '@/lib/ma30w';
import { getRsi } from '@/lib/marketrsi';

export async function GET() {
  return sourceResponse(await getRsi());
}

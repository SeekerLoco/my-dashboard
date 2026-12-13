// API route /api/markets/vix. The data logic lives in lib/marketvix.ts, shared with the
// /api/markets/summary route.
import { sourceResponse } from '@/lib/ma30w';
import { getVix } from '@/lib/marketvix';

export async function GET() {
  return sourceResponse(await getVix());
}

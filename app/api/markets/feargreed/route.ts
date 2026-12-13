// API route /api/markets/feargreed. The data logic lives in lib/marketfeargreed.ts, shared with the
// /api/markets/summary route.
import { sourceResponse } from '@/lib/ma30w';
import { getFearGreed } from '@/lib/marketfeargreed';

export async function GET() {
  return sourceResponse(await getFearGreed());
}

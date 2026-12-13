// API route /api/markets/breadth. The data logic lives in lib/marketbreadth.ts, shared with the
// /api/markets/summary route.
import { sourceResponse } from '@/lib/ma30w';
import { getBreadth } from '@/lib/marketbreadth';

export async function GET() {
  return sourceResponse(await getBreadth());
}

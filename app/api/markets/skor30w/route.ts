// API route /api/markets/skor30w: SKOR live price vs its 30-week simple moving average,
// built from completed weekly closes only (Yahoo Finance chart endpoint, cached 15 minutes).
// Same calculation as /api/markets/sp30w (lib/ma30w.ts).
import { ma30wResponse } from '@/lib/ma30w';

export async function GET() {
  return ma30wResponse('SKOR', 'SKOR');
}

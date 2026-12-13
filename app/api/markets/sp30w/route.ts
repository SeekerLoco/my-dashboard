// API route /api/markets/sp30w: S&P 500 (^GSPC) live price vs its 30-week simple moving average,
// built from completed weekly closes only (Yahoo Finance chart endpoint, cached 15 minutes).
// The calculation lives in lib/ma30w.ts, shared with other 30-week MA routes.
import { ma30wResponse } from '@/lib/ma30w';

export async function GET() {
  return ma30wResponse('^GSPC', 'S&P 500');
}

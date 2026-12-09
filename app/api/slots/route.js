import { admin } from '@/lib/db';
import { NextResponse } from 'next/server';
export const dynamic = 'force-dynamic';
export async function GET(req) {
  const day = new URL(req.url).searchParams.get('day');
  const { data } = await admin().from('orders').select('slot_id').eq('day', day).neq('status', 'cancelado');
  const c = {}; (data || []).forEach(o => { c[o.slot_id] = (c[o.slot_id] || 0) + 1; });
  return NextResponse.json(c);
}

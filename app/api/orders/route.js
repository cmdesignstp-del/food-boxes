import { admin } from '@/lib/db';
import { NextResponse } from 'next/server';
import { deliveryFee } from '@/lib/delivery';
import { todayLX, addDays } from '@/lib/dates';
const bad = (m, s = 400) => NextResponse.json({ error: m }, { status: s });

// Recalcula TUDO no servidor: o cliente nunca decide preços, taxas nem disponibilidade.
export async function POST(req) {
  const b = await req.json(), db = admin(), c = b.customer || {};
  const phone = String(c.phone || '').replace(/\D/g, '').replace(/^351(?=\d{9}$)/, '');
  if (!String(c.name || '').trim() || !/^\d{9}$/.test(phone)) return bad('Nome ou telemóvel inválido.');
  if (!Array.isArray(b.items) || !b.items.length || !['entrega', 'levantamento'].includes(b.mode)) return bad('Pedido inválido.');
  const { data: st } = await db.from('business_settings').select('*');
  const S = Object.fromEntries((st || []).map(r => [r.key, r.value]));
  const sch = S.scheduling, today = todayLX(), normal = addDays(today, sch.min_days), min = sch.urgent_enabled ? addDays(today, 1) : normal;
  if (!b.day || b.day < min) return bad('Data inválida.');
  const urgent = b.day < normal ? Number(sch.urgent_fee) : 0;
  const { data: bl } = await db.from('blocked_dates').select('day').eq('day', b.day);
  if (bl?.length) return bad('Dia indisponível.');
  const { data: slot } = await db.from('delivery_slots').select('*').eq('id', b.slot_id).eq('active', true).maybeSingle();
  if (!slot || slot.mode !== b.mode) return bad('Horário inválido.');
  const { count } = await db.from('orders').select('id', { count: 'exact', head: true }).eq('day', b.day).eq('slot_id', slot.id).neq('status', 'cancelado');
  if (count >= slot.max_orders) return bad('Esse horário esgotou. Escolha outro.');
  let fee = 0;
  if (b.mode === 'entrega') {
    const f = deliveryFee(b.postal_code, S.delivery);
    if (!f.ok || !b.address || !b.city) return bad(f.msg || 'Morada incompleta.');
    fee = f.fee;
  }
  const [{ data: P }, { data: X }] = await Promise.all([db.from('products').select('*').eq('active', true), db.from('extras').select('*').eq('active', true)]);
  let sub = 0; const lines = [];
  for (const it of b.items) {
    const p = P.find(x => x.id === it.product_id); if (!p) return bad('Box indisponível.');
    let t = Number(p.price); const ex = [];
    for (const e of it.extras || []) {
      const x = X.find(y => y.id === e.id), q = Math.floor(e.qty);
      if (!x || q < 1 || q > 20) return bad('Extra inválido.');
      t += Number(x.price) * q; ex.push({ x, q });
    }
    sub += t; lines.push({ p, ex });
  }
  const total = Math.round((sub + fee + urgent) * 100) / 100;
  const code = 'FB-' + b.day.replace(/-/g, '') + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const fail = (e) => { console.error(e); return bad('Não foi possível registar a encomenda.', 500); };
  const { data: cu, error: e1 } = await db.from('customers').insert({ name: c.name.trim(), phone, email: c.email || null }).select().single();
  if (e1) return fail(e1);
  const { data: o, error: e2 } = await db.from('orders').insert({
    code, customer_id: cu.id, mode: b.mode, day: b.day, slot_id: slot.id, slot_label: slot.label,
    address: b.address || null, postal_code: b.postal_code || null, city: b.city || null, notes: b.notes || null,
    subtotal: sub, delivery_fee: fee, urgent_fee: urgent, total, status: b.paid_claim ? 'em_verificacao' : 'pendente' }).select().single();
  if (e2) return fail(e2);
  for (const l of lines) {
    const { data: oi, error } = await db.from('order_items').insert({ order_id: o.id, product_id: l.p.id, name: l.p.name, unit_price: l.p.price }).select().single();
    if (error) return fail(error);
    if (l.ex.length) await db.from('order_item_extras').insert(l.ex.map(({ x, q }) => ({ order_item_id: oi.id, extra_id: x.id, name: x.name, unit_price: x.price, qty: q })));
  }
  if (b.marketing) await db.from('sms_contacts').upsert({ phone, name: c.name, source: 'encomenda', opt_in: true });
  return NextResponse.json({ code, total, mbway: S.mbway_number || '' });
}

import { anon } from '@/lib/db';
import Store from '@/components/Store';
export const dynamic = 'force-dynamic';
export default async function Page() {
  const db = anon();
  const [p, e, pe, s, b, st] = await Promise.all([
    db.from('products').select('*').order('sort'), db.from('extras').select('*').order('sort'),
    db.from('product_extras').select('*'), db.from('delivery_slots').select('*').order('sort'),
    db.from('blocked_dates').select('day'), db.from('business_settings').select('*')]);
  const settings = Object.fromEntries((st.data || []).map(r => [r.key, r.value]));
  return <Store products={p.data || []} extras={e.data || []} links={pe.data || []} slots={s.data || []} blocked={(b.data || []).map(x => x.day)} settings={settings} />;
}

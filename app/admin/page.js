'use client';
import { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
let _sb; const sb = () => _sb || (_sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
const ST = { pendente: 'Pendente de pagamento', em_verificacao: 'Pagamento em verificação', pago: 'Pago', recusado: 'Pagamento recusado', cancelado: 'Cancelado' };
const eur = n => Number(n).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });

export default function Admin() {
  const [on, setOn] = useState(false), [orders, setO] = useState([]), [f, setF] = useState({ day: '', st: '' }), [msg, setMsg] = useState('');
  async function load() {
    const { data, error } = await sb().from('orders').select('*,customers(*),order_items(*,order_item_extras(*))').order('created_at', { ascending: false });
    if (error) return setMsg(error.message); setO(data); setOn(true); setMsg('');
  }
  useEffect(() => { sb().auth.getSession().then(({ data }) => { if (data.session) load(); }); }, []);
  async function login(e) {
    e.preventDefault(); const fd = new FormData(e.target);
    const { error } = await sb().auth.signInWithPassword({ email: fd.get('e'), password: fd.get('p') });
    error ? setMsg('Credenciais inválidas.') : load();
  }
  async function setS(o, s) {
    await sb().from('orders').update({ status: s }).eq('id', o.id);
    if (s === 'pago') { const { data: { user } } = await sb().auth.getUser(); await sb().from('payment_records').insert({ order_id: o.id, amount: o.total, confirmed_by: user.id, confirmed_at: new Date().toISOString() }); }
    load();
  }
  const L = orders.filter(o => (!f.day || o.day === f.day) && (!f.st || o.status === f.st));
  return <main>
    <h1>Administração</h1>
    {!on ? <form className="card" onSubmit={login}><label>Email</label><input name="e" type="email" required /><label>Palavra-passe</label><input name="p" type="password" required />
      <div className="err">{msg}</div><button className="btn">Entrar</button></form> : <>
      <div className="row"><div><label>Data</label><input type="date" value={f.day} onChange={e => setF({ ...f, day: e.target.value })} /></div>
        <div><label>Estado</label><select value={f.st} onChange={e => setF({ ...f, st: e.target.value })}><option value="">Todos</option>{Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
        <button className="btn o s" onClick={async () => { await sb().auth.signOut(); setOn(false); }}>Sair</button></div>
      {msg && <div className="err">{msg}</div>}{!L.length && <p className="m">Sem encomendas (ou a sua conta não está na tabela admins).</p>}
      {L.map(o => <div className="card" key={o.id} style={{ marginBottom: 10 }}>
        <div className="row"><b>{o.code}</b><span className="price">{eur(o.total)}</span></div>
        <p className="m">{o.day} · {o.slot_label} · {o.mode}<br />{o.customers?.name} · {o.customers?.phone}{o.mode === 'entrega' && ` · ${o.address}, ${o.postal_code} ${o.city}`}{o.notes && <><br />Obs: {o.notes}</>}</p>
        <p className="m">{o.order_items.map(i => i.name + (i.order_item_extras.length ? ' (+ ' + i.order_item_extras.map(x => x.qty + '× ' + x.name).join(', ') + ')' : '')).join(' | ')}</p>
        <div className="row"><select style={{ width: 'auto', margin: 0 }} value={o.status} onChange={e => setS(o, e.target.value)}>{Object.entries(ST).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          {o.status !== 'pago' && <button className="btn s" onClick={() => setS(o, 'pago')}>Confirmar pagamento recebido</button>}</div></div>)}</>}
  </main>;
}

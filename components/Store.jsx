'use client';
import { useState, useEffect } from 'react';
import { deliveryFee } from '@/lib/delivery';
import { todayLX, addDays } from '@/lib/dates';
const eur = n => Number(n).toLocaleString('pt-PT', { style: 'currency', currency: 'EUR' });
const fmt = s => new Date(s + 'T12:00').toLocaleDateString('pt-PT', { weekday: 'short', day: '2-digit', month: '2-digit' });
const Pic = ({ o, s = 44 }) => o.image_url ? <img src={o.image_url} alt={o.name} /> :
  <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M21 8l-9-5-9 5v8l9 5 9-5zM3 8l9 5 9-5M12 13v8" /></svg>;

export default function Store({ products, extras, links, slots, blocked, settings }) {
  const [v, setV] = useState('menu'), [cart, setCart] = useState([]), [dr, setDr] = useState(null);
  const [mode, setMode] = useState('entrega'), [day, setDay] = useState(''), [slot, setSlot] = useState(''), [used, setUsed] = useState({});
  const [cu, setCu] = useState({}), [err, setErr] = useState(''), [done, setDone] = useState(null), [busy, setBusy] = useState(false);
  const sch = settings.scheduling || { min_days: 2, urgent_enabled: false, urgent_fee: 0 };
  const today = todayLX(), normal = addDays(today, sch.min_days), min = sch.urgent_enabled ? addDays(today, 1) : normal;
  const dates = []; for (let i = 0; dates.length < 5 && i < 60; i++) { const d = addDays(min, i); if (!blocked.includes(d)) dates.push(d); }
  const urgent = day && day < normal ? Number(sch.urgent_fee) : 0;
  const sl = slots.filter(s => s.mode === mode);
  const price = i => Number(i.p.price) + Object.entries(i.q).reduce((a, [id, q]) => a + q * Number(extras.find(e => e.id === id)?.price || 0), 0);
  const sub = cart.reduce((a, i) => a + price(i), 0);
  const df = mode === 'entrega' ? deliveryFee(cu.postal_code, settings.delivery || { north_prefixes: [] }) : { ok: true, fee: 0 };
  const total = sub + (df.fee || 0) + urgent;
  useEffect(() => { if (day) fetch('/api/slots?day=' + day).then(r => r.json()).then(setUsed).catch(() => {}); }, [day]);
  useEffect(() => { const t = localStorage.getItem('fb_theme'); if (t) document.documentElement.dataset.theme = t; }, []);
  const tg = () => { const t = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light'; document.documentElement.dataset.theme = t; localStorage.setItem('fb_theme', t); };
  const go = x => { setV(x); setErr(''); window.scrollTo(0, 0); };
  const q = (id, d) => setDr(x => ({ ...x, q: { ...x.q, [id]: Math.max(0, (x.q[id] || 0) + d) } }));
  const F = (k, l, t = 'text') => <><label>{l}</label><input type={t} value={cu[k] || ''} onChange={e => setCu({ ...cu, [k]: e.target.value })} /></>;
  const extrasOf = dr && extras.filter(e => e.kind === 'complemento' && links.some(l => l.product_id === dr.p.id && l.extra_id === e.id));
  const desserts = extras.filter(e => e.kind === 'sobremesa');
  const grid = list => <div className="grid ex">{list.map(x => <div className="card" key={x.id} style={{ padding: 12 }}>
    <div className="ph" style={{ height: 70 }}><Pic o={x} s={30} /></div><b style={{ fontSize: '.9rem', display: 'block', minHeight: '2.6em' }}>{x.name}</b>
    <div className="price">{eur(x.price)}</div>
    <div className="qty" style={{ justifyContent: 'space-between', marginTop: 8 }}><button onClick={() => q(x.id, -1)}>−</button><b>{dr.q[x.id] || 0}</b><button onClick={() => q(x.id, 1)}>+</button></div></div>)}</div>;

  function validate() {
    const ph = (cu.phone || '').replace(/\D/g, '').replace(/^351(?=\d{9}$)/, '');
    if (!(cu.name || '').trim() || !/^\d{9}$/.test(ph)) return 'Indique o nome e um telemóvel com 9 dígitos.';
    if (mode === 'entrega' && (!(cu.address || '').trim() || !(cu.city || '').trim() || !df.ok)) return df.msg || 'Preencha a morada completa.';
    return '';
  }
  async function submit(paid) {
    setBusy(true); setErr('');
    const r = await fetch('/api/orders', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({
      items: cart.map(i => ({ product_id: i.p.id, extras: Object.entries(i.q).filter(([, n]) => n > 0).map(([id, qty]) => ({ id, qty })) })),
      mode, day, slot_id: slot, customer: { name: cu.name, phone: cu.phone, email: cu.email }, address: cu.address, postal_code: cu.postal_code,
      city: cu.city, notes: cu.notes, marketing: !!cu.mk, paid_claim: paid }) });
    const j = await r.json(); setBusy(false);
    if (!r.ok) return setErr(j.error || 'Erro ao submeter.');
    setDone(j); setCart([]); go('done');
  }

  return <>
    <header>
      <div className="nav-inner">
        <button className="logo" onClick={() => go('menu')} aria-label="FOOD BOXES início"><span className="logo-mark">FB</span><span>FOOD <i>BOXES</i><small>GOOD FOOD. GREAT BOXES.</small></span></button>
        <nav className="desktop-nav"><button onClick={() => go('menu')}>As nossas boxes</button><a href="#como-funciona" onClick={() => v !== 'menu' && go('menu')}>Como funciona</a></nav>
        <div className="nav-actions"><button className="theme-btn" onClick={tg} aria-label="Alternar tema">◐</button>
          <button className="cart-btn" onClick={() => go('cart')}><span>O teu carrinho</span><b>{cart.length}</b></button></div>
      </div>
    </header>
    <main>
    {v === 'menu' && <>
      <section className="hero">
        <div className="hero-copy"><span className="eyebrow"><span className="eyebrow-dot"></span> FEITO PARA PARTILHAR</span>
          <h1>Boa comida.<br/><em>Momentos melhores.</em></h1>
          <p>Escolhe a tua box, junta os teus favoritos e recebe tudo pronto para desfrutar. Simples assim.</p>
          <button className="btn hero-btn" onClick={() => document.getElementById('boxes')?.scrollIntoView({behavior:'smooth'})}>ESCOLHER A MINHA BOX <span>↗</span></button>
          <div className="hero-notes"><span>✦ Preparado com cuidado</span><span>✦ Encomenda simples</span></div>
        </div>
        <div className="hero-art">
          <div className="hero-orbit orbit-one"></div><div className="hero-orbit orbit-two"></div>
          <div className="hero-sticker">GOOD<br/>FOOD<br/><b>CLUB</b></div>
          <div className="hero-food">{products[0] && <Pic o={products[0]} s={240}/>}</div>
          <div className="hero-caption"><span>01 /</span> A TUA PRÓXIMA BOX FAVORITA</div>
        </div>
      </section>
      <section className="promise-strip"><div><b>01</b><span>ESCOLHE A BOX</span></div><div><b>02</b><span>PERSONALIZA</span></div><div><b>03</b><span>AGENDA E DESFRUTA</span></div></section>
      <section className="menu-section" id="boxes">
        <div className="section-heading"><div><span className="eyebrow">O MENU</span><h2>Escolhe o teu<br/><em>momento favorito.</em></h2></div><p>Há uma box à tua espera.<br/>Qual vai ser a tua escolha?</p></div>
        <div className="grid">{products.map((p,i) => <article className="card product-card" key={p.id}>
          <div className="product-photo"><span className="product-index">0{i+1}</span><Pic o={p} s={56}/>{p.tag && <span className="product-tag">{p.tag}</span>}</div>
          <div className="product-info"><h3>{p.name}</h3><p className="m">{p.description}</p>
            <div className="product-bottom"><span className="price">{eur(p.price)}</span><button className="btn s" onClick={() => { setDr({ p, q: {} }); go('extras'); }}>ESCOLHER <span>↗</span></button></div>
          </div></article>)}</div>
        {products.length === 0 && <div className="empty-menu">Estamos a preparar o menu. Volta em breve.</div>}
      </section>
      <section className="how-section" id="como-funciona"><span className="eyebrow">SEM COMPLICAÇÕES</span><h2>A tua box.<br/><em>Do teu jeito.</em></h2>
        <div className="how-grid"><div><b>01</b><h3>Escolhe</h3><p>Encontra a box que combina contigo.</p></div><div><b>02</b><h3>Personaliza</h3><p>Adiciona complementos e sobremesas.</p></div><div><b>03</b><h3>Recebe</h3><p>Agenda a entrega ou o levantamento.</p></div></div>
      </section>
    </>}

    {v === 'extras' && dr && <><button className="lnk" onClick={() => go('menu')}>← Voltar ao menu</button><h1>{dr.p.name}</h1><p className="m">{dr.p.description}</p>
      <h2 style={{ marginTop: 24 }}>Queres tornar a tua box ainda mais completa?</h2>
      <h3>Complementos da box</h3>{grid(extrasOf)}
      {desserts.length > 0 && <><h3 style={{ marginTop: 24 }}>Sobremesas</h3>{grid(desserts)}</>}
      <div className="bar row"><div><span className="m">Total desta box</span><div className="tot">{eur(price(dr))}</div></div>
        <button className="btn" onClick={() => { setCart([...cart, dr]); setDr(null); go('cart'); }}>Continuar</button></div></>}

    {v === 'cart' && <><h1>Carrinho</h1>{!cart.length ? <><p className="m">O carrinho está vazio.</p><button className="btn" onClick={() => go('menu')}>Ver menu</button></> : <>
      {cart.map((i, k) => <div className="card" key={k} style={{ marginBottom: 12 }}><div className="row"><h3>{i.p.name}</h3><span className="price">{eur(i.p.price)}</span></div>
        {Object.entries(i.q).filter(([, n]) => n > 0).map(([id, n]) => { const e = extras.find(x => x.id === id); return <div className="row m" key={id}><span>{n}× {e.name}</span><span>{eur(n * e.price)}</span></div>; })}
        <div className="row" style={{ marginTop: 8 }}><b>Subtotal: {eur(price(i))}</b><button className="btn o s" onClick={() => setCart(cart.filter((_, j) => j !== k))}>Remover</button></div></div>)}
      <div className="tot">Total: {eur(sub)}</div><p className="m">A taxa de entrega e o suplemento de urgência são somados mais à frente.</p>
      <div className="row"><button className="btn o" onClick={() => go('menu')}>Continuar a comprar</button><button className="btn" onClick={() => go('sched')}>Agendar encomenda</button></div></>}</>}

    {v === 'sched' && <><h1>Agendamento</h1>
      <p className="m">Primeira data disponível: <b>{fmt(min)}</b>.{sch.urgent_enabled && ` Datas marcadas como urgentes têm um suplemento de ${eur(sch.urgent_fee)}.`}</p>
      <div className="row" style={{ justifyContent: 'flex-start' }}>{[['entrega', 'Entrega ao domicílio'], ['levantamento', 'Levantamento']].map(([m, l]) => <button key={m} className={'slot' + (mode === m ? ' on' : '')} onClick={() => { setMode(m); setSlot(''); }}>{l}</button>)}</div>
      {mode === 'levantamento' && settings.pickup_address && <div className="card" style={{ margin: '12px 0' }}>Levantamento em:<br /><b>{settings.pickup_address}</b></div>}
      <label style={{ display: 'block', marginTop: 14 }}>Escolhe uma das próximas datas</label>
      <div className="slots">{dates.map(d => <button key={d} className={'slot' + (day === d ? ' on' : '')} onClick={() => { setDay(d); setSlot(''); }}>{fmt(d)}{d < normal && <><br /><small>Urgente +{sch.urgent_fee} €</small></>}</button>)}</div>
      {day && <><label>Horários sugeridos</label><div className="slots">{sl.map(s => { const full = (used[s.id] || 0) >= s.max_orders; return <button key={s.id} disabled={full} className={'slot' + (slot === s.id ? ' on' : '')} onClick={() => setSlot(s.id)}>{s.label}{full && <><br /><small>Esgotado</small></>}</button>; })}</div></>}
      <div className="row"><button className="btn o" onClick={() => go('cart')}>Voltar</button><button className="btn" disabled={!day || !slot} onClick={() => go('details')}>Continuar</button></div></>}

    {v === 'details' && <><h1>Os teus dados</h1>{F('name', 'Nome completo *')}{F('phone', 'Telemóvel *', 'tel')}{F('email', 'Email (opcional)', 'email')}
      {mode === 'entrega' && <>{F('address', 'Morada de entrega *')}{F('postal_code', 'Código postal *')}{F('city', 'Localidade *')}
        <div className="m" style={{ margin: '-6px 0 12px', color: 'var(--g)' }}>{df.ok ? (df.km ? `Distância estimada ~${df.km.toFixed(1)} km · ` : '') + 'taxa de entrega ' + eur(df.fee) : df.msg}</div></>}
      <label>Observações</label><textarea rows="3" value={cu.notes || ''} onChange={e => setCu({ ...cu, notes: e.target.value })} />
      <label style={{ display: 'block', marginBottom: 12 }}><input type="checkbox" style={{ width: 'auto', margin: '0 8px 0 0' }} checked={!!cu.mk} onChange={e => setCu({ ...cu, mk: e.target.checked })} />Quero receber promoções por SMS (opcional)</label>
      <div className="err">{err}</div><div className="row"><button className="btn o" onClick={() => go('sched')}>Voltar</button><button className="btn" onClick={() => { const e = validate(); e ? setErr(e) : go('pay'); }}>Ir para pagamento</button></div></>}

    {v === 'pay' && <><h1>Pagamento por MB WAY</h1><div className="card"><p className="m">Valor total a pagar</p><div className="tot">{eur(total)}</div>
      <p className="m">{eur(sub)} em produtos{df.fee ? ` + ${eur(df.fee)} de entrega` : ''}{urgent ? ` + ${eur(urgent)} de urgência` : ''}</p><p>Enviar dinheiro para:</p>
      {settings.mbway_number ? <div className="row"><b style={{ fontSize: '1.4rem' }}>{settings.mbway_number}</b><button className="btn s" onClick={() => navigator.clipboard?.writeText(settings.mbway_number)}>Copiar número</button></div> : <div className="warn">[NÚMERO MB WAY POR CONFIGURAR]</div>}
      <ol><li>Abrir a aplicação MB WAY.</li><li>Selecionar “Enviar dinheiro”.</li><li>Introduzir o número MB WAY da loja.</li><li>Introduzir o valor exato da encomenda.</li><li>Confirmar o pagamento.</li></ol>
      <p className="m">A encomenda só fica paga depois de a loja confirmar o recebimento.</p></div>
      <div className="err">{err}</div><div className="row" style={{ marginTop: 14 }}><button className="btn o" disabled={busy} onClick={() => submit(false)}>Submeter e pagar depois</button><button className="btn" disabled={busy} onClick={() => submit(true)}>Já enviei o pagamento</button></div></>}

    {v === 'done' && done && <><h1>Encomenda registada</h1><div className="card"><p className="m">Número da encomenda</p><div className="tot">{done.code}</div>
      <p>Total: <b>{eur(done.total)}</b></p>{done.mbway && <p>MB WAY: <b>{done.mbway}</b></p>}<p className="m">O estado só passa a Pago depois de a loja confirmar o recebimento.</p></div>
      <button className="btn" onClick={() => go('menu')}>Voltar ao início</button></>}
    </main>
    <footer className="site-footer"><div className="footer-inner"><div className="footer-brand"><span className="logo-mark">FB</span><div><b>FOOD BOXES</b><small>GOOD FOOD. GREAT BOXES.</small></div></div><p>Boa comida, sem complicações.<br/>Feito para os teus melhores momentos.</p><span className="footer-copy">© {new Date().getFullYear()} FOOD BOXES</span></div></footer>
    </>;
}

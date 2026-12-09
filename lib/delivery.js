// Centros aproximados por código postal (4 dígitos). Estimativa em linha reta x1,3. Rever/expandir.
const CP = {'2845':[38.620,-9.115],'2840':[38.640,-9.100],'2855':[38.600,-9.150],'2830':[38.663,-9.073],'2835':[38.656,-9.047],'2810':[38.665,-9.155],'2800':[38.678,-9.158],'2805':[38.660,-9.170],'2815':[38.650,-9.190],'2825':[38.640,-9.230],'2865':[38.560,-9.100],'2860':[38.650,-8.990],'2870':[38.706,-8.973],'2975':[38.570,-9.040],'2900':[38.525,-8.890],'2910':[38.525,-8.890],'2890':[38.755,-8.960]};
export function deliveryFee(zip, d) {
  const z = String(zip || '').replace(/\D/g, '');
  if (z.length < 4) return { ok: false, msg: 'Introduza o código postal para calcular a taxa de entrega.' };
  const p4 = z.slice(0, 4);
  if (z[0] === '1' || (d.north_prefixes || []).includes(p4)) return { ok: true, fee: Number(d.north_fee) };
  const p = CP[p4];
  if (!p) return { ok: false, msg: 'Código postal fora da zona de entrega conhecida. Contacte-nos.' };
  const R = Math.PI / 180, a = Math.sin((p[0] - d.ref_lat) * R / 2) ** 2 + Math.cos(d.ref_lat * R) * Math.cos(p[0] * R) * Math.sin((p[1] - d.ref_lon) * R / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(a)) * 1.3;
  if (km > d.max_km) return { ok: false, msg: `Distância estimada de ${km.toFixed(1)} km, acima do limite (${d.max_km} km).` };
  return { ok: true, km, fee: Math.round((d.base + Math.max(0, km - d.included_km) * d.per_km) * 10) / 10 };
}

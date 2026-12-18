/* Caixa de pedidos do agendamento por link (Cloudflare Pages Function + KV).
   Precisa de um KV namespace ligado ao projeto com o nome PEDIDOS. Sem ele, responde 501 e o
   app/página voltam ao fluxo antigo (mensagem pelo WhatsApp).
   Rotas (todas POST, JSON):
     /api/registrar  {sid, h}            app registra o estúdio (h = SHA-256 do segredo, hex)
     /api/pedido     {sid, name, sv, date, time, dur, price}   cliente envia pedido (sem segredo)
     /api/pedidos    {sid, sec}          app lista pedidos pendentes
     /api/baixa      {sid, sec, ids}     app remove pedidos já tratados */
const TTL = 60 * 60 * 24 * 14, MAX_PENDING = 40, HEX = /^[0-9a-f]{64}$/, SID = /^[A-Za-z0-9_-]{16,40}$/;
const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
async function sha(t) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); }
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
async function auth(kv, b) {
  if (!b || !SID.test(b.sid || '') || typeof b.sec !== 'string' || b.sec.length < 16 || b.sec.length > 80) return false;
  const h = await kv.get('reg:' + b.sid);
  return !!h && h === await sha(b.sec);
}
export async function onRequest({ request, env, params }) {
  if (request.method !== 'POST') return J({ erro: 'método' }, 405);
  const kv = env.PEDIDOS; if (!kv) return J({ erro: 'sem-kv' }, 501);
  const route = [].concat(params.route || []).join('/');
  let b; try { const t = await request.text(); if (t.length > 4000) return J({ erro: 'grande' }, 413); b = JSON.parse(t); } catch (e) { return J({ erro: 'json' }, 400); }
  if (!b || !SID.test(b.sid || '')) return J({ erro: 'sid' }, 400);
  if (route === 'registrar') {
    if (!HEX.test(b.h || '')) return J({ erro: 'h' }, 400);
    const cur = await kv.get('reg:' + b.sid);
    if (cur && cur !== b.h) return J({ erro: 'existe' }, 409);
    if (!cur) await kv.put('reg:' + b.sid, b.h);
    return J({ ok: 1 });
  }
  if (route === 'pedido') {
    if (!(await kv.get('reg:' + b.sid))) return J({ erro: 'desconhecido' }, 404);
    // vários serviços: items = [[nome, minutos, preço], ...]; sv continua com os nomes juntos (compatível com a versão antiga do app)
    const items = (Array.isArray(b.items) ? b.items : []).slice(0, 8).map(i => Array.isArray(i) ? [clean(i[0], 80), Math.min(600, Math.max(5, +i[1] || 60)), Math.max(0, +i[2] || 0)] : null).filter(i => i && i[0]);
    const p = { name: clean(b.name, 60), sv: items.length ? items.map(i => i[0]).join(' + ').slice(0, 300) : clean(b.sv, 80), date: clean(b.date, 10), time: clean(b.time, 5), dur: Math.min(1200, Math.max(5, +b.dur || 60)), price: Math.max(0, +b.price || 0) };
    if (items.length) p.items = items;
    if (p.name.length < 2 || !p.sv || !/^\d{4}-\d{2}-\d{2}$/.test(p.date) || !/^\d{2}:\d{2}$/.test(p.time)) return J({ erro: 'dados' }, 400);
    const list = await kv.list({ prefix: 'req:' + b.sid + ':', limit: MAX_PENDING + 1 });
    if (list.keys.length >= MAX_PENDING) return J({ erro: 'cheio' }, 429);
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    await kv.put('req:' + b.sid + ':' + id, JSON.stringify({ ...p, id, at: Date.now() }), { expirationTtl: TTL });
    return J({ ok: 1, id });
  }
  if (route === 'pedidos') {
    if (!(await auth(kv, b))) return J({ erro: 'auth' }, 403);
    const list = await kv.list({ prefix: 'req:' + b.sid + ':', limit: 100 });
    const items = (await Promise.all(list.keys.map(k => kv.get(k.name)))).filter(Boolean).map(t => JSON.parse(t));
    items.sort((x, y) => x.at - y.at);
    return J({ ok: 1, items });
  }
  if (route === 'baixa') {
    if (!(await auth(kv, b))) return J({ erro: 'auth' }, 403);
    const ids = (Array.isArray(b.ids) ? b.ids : []).slice(0, 50).filter(i => /^[a-z0-9]{4,24}$/.test(i));
    await Promise.all(ids.map(i => kv.delete('req:' + b.sid + ':' + i)));
    return J({ ok: 1 });
  }
  return J({ erro: 'rota' }, 404);
}

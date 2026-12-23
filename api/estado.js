const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const CHAVE = 'olympo:vistoria';

async function redis(...cmd) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}` }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('banco');
  return (await r.json()).result;
}

module.exports = async (req, res) => {
  // Visitantes dividem um cache de 4 s para não estourar o limite do banco
  const publico = req.method === 'GET' && !req.query?.img && !req.headers.authorization;
  res.setHeader('Cache-Control', publico ? 's-maxage=4' : 'no-store');
  if (!URL_ || !TOKEN) return res.status(503).json({ erro: 'sem-banco' });
  try {
    if (req.method === 'GET') {
      const n = req.query?.img;
      if (n) return res.json({ img: (await redis('GET', `${CHAVE}:img:${+n}`)) || '' });
      const flat = (await redis('HGETALL', CHAVE)) || [];
      const estado = {};
      for (let i = 0; i < flat.length; i += 2) estado[flat[i]] = flat[i + 1];
      return res.json(estado);
    }
    if (req.method !== 'POST') return res.status(405).end();
    const { usuario, senha, acao, campo, valor } = req.body || {};
    const certo = process.env.USUARIO_EQUIPE || 'ceosolympo';
    if (!process.env.SENHA_EQUIPE || usuario !== certo || senha !== process.env.SENHA_EQUIPE) return res.status(401).json({ erro: 'login' });
    if (acao === 'login') return res.json({ ok: true });
    const foto = /^(\d{1,13}):img$/.exec(campo);
    if (foto) {
      if (typeof valor !== 'string' || valor.length > 900000 || (valor && !/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(valor)))
        return res.status(400).json({ erro: 'dados' });
      await redis(...(valor ? ['SET', `${CHAVE}:img:${foto[1]}`, valor] : ['DEL', `${CHAVE}:img:${foto[1]}`]));
      await redis('HSET', CHAVE, campo, valor ? String(Date.now()) : '');
      return res.json({ ok: true });
    }
    let ok = typeof valor === 'string' && valor.length <= 500 && (
      /^\d{1,13}:(d[0-2]|s[01]|f[01]|w[0-2]|obs|print)$/.test(campo) || (/^x:\d{1,13}$/.test(campo) && valor === '1'));
    if (/^n:\d{1,13}$/.test(campo)) ok = typeof valor === 'string' && valor.length <= 120;
    if (/^q:\d{13}$/.test(campo)) {
      const q = JSON.parse(valor);
      ok = valor.length <= 500 && Array.isArray(q) && q.length === 2 && q.every(t => typeof t === 'string' && t);
    }
    if (!ok) return res.status(400).json({ erro: 'dados' });
    await redis('HSET', CHAVE, campo, valor);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ erro: 'falha' });
  }
};

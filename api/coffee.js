// Shared coffee counter for the "Fuel the Designer" game at the bottom of the portfolio.
// Every finished round adds the beans collected to one running total that all visitors share.
// It stores the total in Redis through its REST API, so it needs a Redis database connected to the Vercel project
// (Vercel > Storage > Upstash Redis). Connecting one adds the variables below on its own.
// Without them this answers 503 and the game simply shows the visitor's own total instead.
const URL_ = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
const KEY = 'portfolio:coffee-total';
const MAX_PER_ROUND = 400;                       // more than any board holds, so a made-up huge number is refused

async function redis(command) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify(command) });
  if (!r.ok) throw new Error('redis ' + r.status);
  return (await r.json()).result;
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOKEN) { res.status(503).json({ error: 'The coffee counter is not set up yet.' }); return; }
  try {
    if (req.method === 'POST') {
      let body = req.body;
      if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
      const n = Math.floor(Number(body && body.beans));
      if (!Number.isFinite(n) || n < 1 || n > MAX_PER_ROUND) { res.status(400).json({ error: 'beans must be a whole number from 1 to ' + MAX_PER_ROUND }); return; }
      res.status(200).json({ total: Number(await redis(['INCRBY', KEY, n])) });
      return;
    }
    if (req.method === 'GET') { res.status(200).json({ total: Number(await redis(['GET', KEY])) || 0 }); return; }
    res.setHeader('Allow', 'GET, POST');
    res.status(405).json({ error: 'GET or POST only' });
  } catch (e) {
    res.status(502).json({ error: 'The coffee counter is unavailable right now.' });
  }
};

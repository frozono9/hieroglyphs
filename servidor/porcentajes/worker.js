// How many people get each puzzle at the first try. Two numbers for each puzzle, and nothing
// about who played: no address, no identifier, no date. It fits in Cloudflare's free plan.
//   POST /  {"k":"388","ok":1}   the first answer somebody gave, right (1) or wrong (0)
//   GET  /  {"388":12}           percentages, only of the puzzles with enough answers
const ENOUGH = 100
const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json; charset=utf-8' }

export default {
  async fetch(request, env, context) {
    if (request.method === 'POST') {
      let sent
      try { sent = JSON.parse((await request.text()).slice(0, 100)) } catch { return new Response(null, { status: 400, headers }) }
      const { k, ok } = sent ?? {}
      // The number of a puzzle, or C and the number of a film. Nothing else gets in.
      if (typeof k !== 'string' || !/^C?[1-9]\d{0,3}$/.test(k) || ![0, 1].includes(ok)) return new Response(null, { status: 400, headers })
      await env.DB.prepare('INSERT INTO first_tries (k, ok, n) VALUES (?1, ?2, 1) ON CONFLICT (k) DO UPDATE SET ok = ok + ?2, n = n + 1').bind(k, ok).run()
      return new Response(null, { status: 204, headers })
    }
    if (request.method !== 'GET') return new Response(null, { status: 405, headers })
    const kept = await caches.default.match(request)
    if (kept) return kept
    const { results } = await env.DB.prepare('SELECT k, ok, n FROM first_tries WHERE n >= ?1').bind(ENOUGH).all()
    const answer = new Response(JSON.stringify(Object.fromEntries(results.map(({ k, ok, n }) => [k, Math.round(ok * 100 / n)]))),
      { headers: { ...headers, 'Cache-Control': 'public, max-age=3600' } })
    context.waitUntil(caches.default.put(request, answer.clone()))
    return answer
  },
}

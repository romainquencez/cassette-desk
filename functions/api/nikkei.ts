// Production counterpart of the Vite dev/preview proxy in vite.config.ts:
// Yahoo Finance sends no CORS header, so the Nikkei widget goes through here.
export const onRequestGet = async () => {
  const res = await fetch(
    'https://query1.finance.yahoo.com/v8/finance/chart/%5EN225?range=1d&interval=5m',
    { headers: { 'User-Agent': 'Mozilla/5.0' } },
  )
  return new Response(res.body, {
    status: res.status,
    headers: {
      'Content-Type': res.headers.get('Content-Type') ?? 'application/json',
      'Cache-Control': 'public, max-age=60',
    },
  })
}

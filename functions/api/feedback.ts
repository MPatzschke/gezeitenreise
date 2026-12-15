// Cloudflare Pages Function: POST /api/feedback
// Speichert Bewertung und Text in einem KV-Namespace (Binding "FEEDBACK"). Keine IP, keine Kennungen.
interface KV {
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}
interface Env {
  FEEDBACK?: KV;
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

export const onRequestPost = async ({ request, env }: { request: Request; env: Env }) => {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    return json({ error: 'Ungueltige Anfrage' }, 400);
  }
  const d = data as Record<string, unknown>;
  const rating = Number(d['rating']);
  const text = typeof d['text'] === 'string' ? d['text'].slice(0, 1500) : '';
  const episode = typeof d['episode'] === 'string' ? d['episode'].slice(0, 40) : 'unbekannt';
  const version = typeof d['version'] === 'string' ? d['version'].slice(0, 20) : '';
  if (!Number.isInteger(rating) || rating < 0 || rating > 5 || (rating === 0 && text === '')) {
    return json({ error: 'Ungueltige Bewertung' }, 400);
  }
  if (!env.FEEDBACK) return json({ error: 'Speicher nicht eingerichtet' }, 503);
  const key = `fb:${new Date().toISOString()}:${crypto.randomUUID()}`;
  await env.FEEDBACK.put(key, JSON.stringify({ rating, text, episode, version }), {
    expirationTtl: 60 * 60 * 24 * 180,
  });
  return json({ ok: true });
};

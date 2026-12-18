// Zet een ingesproken opname om in tekst met Gemini.
// De browser stuurt de audio (webm of mp4) als ruwe body; de sleutel blijft op de server.
export const config = { runtime: 'edge' };

const MAX_BYTES = 4 * 1024 * 1024; // ruim 5 minuten spraak

const PROMPT = `Schrijf deze Nederlandse spraakopname letterlijk uit.
- Geef alleen de uitgeschreven tekst, zonder inleiding, aanhalingstekens of uitleg.
- Verander, verbeter of vat niets samen. Voeg niets toe.
- Losse letters zijn initialen van een kind: schrijf ze als hoofdletters zonder punten, bijvoorbeeld "LB".
- "Ago" is de organisatie Ago Natura; schrijf het als "Ago".
- Is er niets te verstaan of is het stil, geef dan een lege tekst.`;

const json = (data: unknown, status: number) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

function naarBase64(bytes: Uint8Array): string {
  let binair = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binair += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binair);
}

async function vraagGemini(data: string, mimeType: string, apiKey: string, metThinking: boolean): Promise<Response> {
  const model = process.env.GEMINI_MODEL || 'gemini-3-flash-preview';
  const generationConfig: Record<string, unknown> = { temperature: 0 };
  if (metThinking) generationConfig.thinkingConfig = { thinkingLevel: process.env.GEMINI_THINKING || 'minimal' };
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ inlineData: { mimeType, data } }, { text: PROMPT }] }],
      generationConfig,
    }),
  });
}

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'Gebruik POST' }, 405);
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return json({ error: 'GEMINI_API_KEY ontbreekt op de server.' }, 500);

  const soort = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (!/^audio\/(webm|mp4|mpeg|ogg|wav|aac|x-m4a)$/.test(soort)) return json({ error: 'Onbekend geluidsformaat.' }, 400);
  const bytes = new Uint8Array(await req.arrayBuffer());
  if (bytes.length === 0) return json({ tekst: '' }, 200);
  if (bytes.length > MAX_BYTES) return json({ error: 'De opname is te lang.' }, 413);

  const data = naarBase64(bytes);
  const start = Date.now();
  // Gemini kent niet elk audioformaat bij naam; webm en mp4 werken altijd als video-container.
  const pogingen = [soort, soort.replace('audio/', 'video/').replace('x-m4a', 'mp4')];
  let res: Response | null = null;
  let detail = '';
  for (const mime of [...new Set(pogingen)]) {
    detail = '';
    res = await vraagGemini(data, mime, apiKey, true);
    if (res.status === 400) {
      detail = await res.text();
      if (/thinking/i.test(detail)) res = await vraagGemini(data, mime, apiKey, false);
    }
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 500));
      res = await vraagGemini(data, mime, apiKey, true);
    }
    if (res.ok) break;
    if (!detail) detail = await res.text().catch(() => '');
  }
  if (!res || !res.ok) {
    console.error(`transcribe: Gemini gaf status ${res?.status}: ${detail.slice(0, 300)}`);
    if (res?.status === 429) return json({ error: 'overbelast' }, 429);
    return json({ error: 'Uitschrijven lukte niet.' }, 502);
  }
  const antwoord = await res.json();
  const tekst = (antwoord?.candidates?.[0]?.content?.parts || [])
    .filter((p: any) => p.text && !p.thought)
    .map((p: any) => p.text)
    .join('')
    .trim();
  console.log(`transcribe: ${bytes.length} bytes in ${Date.now() - start} ms`);
  return json({ tekst }, 200);
}

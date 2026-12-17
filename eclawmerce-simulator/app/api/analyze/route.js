import { NextResponse } from 'next/server';
import { buildPrompt, localAnalyze, normalizeInput, sanitizeAnalysis } from '@/lib/engine';
import { getUser } from '@/lib/auth-server';
import { ANALYZE_LIMIT, allow } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// GET tells the browser whether Claude analysis is switched on (an API key is set).
export async function GET() {
  return NextResponse.json({ claude: !!process.env.ANTHROPIC_API_KEY });
}

export async function POST(req) {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'please log in' }, { status: 401 });
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) {
    return NextResponse.json({ error: 'ANTHROPIC_API_KEY is not set on the server.' }, { status: 503 });
  }

  if (!(await allow('analyze:' + user, ANALYZE_LIMIT(), 3600))) {
    return NextResponse.json({ error: `limit of ${ANALYZE_LIMIT()} Claude analyses an hour reached; try again later` }, { status: 429 });
  }

  let input;
  try {
    input = normalizeInput(await req.json());
  } catch {
    return NextResponse.json({ error: 'Invalid request body.' }, { status: 400 });
  }

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': key,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
        max_tokens: 3000,
        messages: [{ role: 'user', content: buildPrompt(input) }],
      }),
    });

    if (!r.ok) {
      const detail = await r.text();
      const reason =
        r.status === 401 ? 'the API key was rejected; check ANTHROPIC_API_KEY'
        : r.status === 429 ? 'rate limited; wait a minute'
        : `Claude API error ${r.status}`;
      return NextResponse.json(
        { error: reason, detail: detail.slice(0, 500) },
        { status: r.status === 429 ? 429 : 502 }
      );
    }

    const data = await r.json();
    const text = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('');
    const json = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
    const result = sanitizeAnalysis(json, localAnalyze(input));
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err?.message || 'Analysis failed.' }, { status: 502 });
  }
}

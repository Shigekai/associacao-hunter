import { getPortrait } from '@/lib/api';

const forwardedHeaders = [
  'Content-Type',
  'Cache-Control',
  'X-Content-Type-Options',
];

export async function GET(
  _request: Request,
  { params }: RouteContext<'/api/hunters/[hunterId]/portrait'>,
) {
  const { hunterId } = await params;
  try {
    const portrait = await getPortrait(hunterId);
    const headers = new Headers();
    for (const name of forwardedHeaders) {
      const value = portrait.headers.get(name);
      if (value) {
        headers.set(name, value);
      }
    }
    return new Response(portrait.body, { status: portrait.status, headers });
  } catch (error) {
    console.error('Portrait request failed', error);
    return Response.json(
      { error: 'Falha ao consultar a API' },
      { status: 502 },
    );
  }
}

// @vitest-environment node
import { describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/hunters/[hunterId]/portrait/route';
import { getPortrait } from '@/lib/api';

vi.mock('@/lib/api');

function requestPortrait(hunterId: string) {
  return GET(new Request(`http://localhost/api/hunters/${hunterId}/portrait`), {
    params: Promise.resolve({ hunterId }),
  });
}

describe('GET /api/hunters/[hunterId]/portrait', () => {
  it('forwards the image with its type and cache headers only', async () => {
    vi.mocked(getPortrait).mockResolvedValue(
      new Response('bytes', {
        headers: {
          'Content-Type': 'image/jpeg',
          'Cache-Control': 'public, max-age=86400',
          'X-Content-Type-Options': 'nosniff',
          ETag: 'W/"5-abc"',
        },
      }),
    );

    const response = await requestPortrait('3');

    expect(getPortrait).toHaveBeenCalledWith('3');
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('bytes');
    expect(Object.fromEntries(response.headers)).toEqual({
      'content-type': 'image/jpeg',
      'cache-control': 'public, max-age=86400',
      'x-content-type-options': 'nosniff',
    });
  });

  it('forwards an API error status', async () => {
    vi.mocked(getPortrait).mockResolvedValue(
      Response.json({ error: 'Retrato não encontrado' }, { status: 404 }),
    );

    const response = await requestPortrait('10');

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: 'Retrato não encontrado' });
  });

  it('answers 502 when the API fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(getPortrait).mockRejectedValue(new TypeError('fetch failed'));

    const response = await requestPortrait('3');

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({
      error: 'Falha ao consultar a API',
    });
  });
});

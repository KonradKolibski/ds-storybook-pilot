// Cloudflare Worker: odbiera webhook Figmy LIBRARY_PUBLISH i przekazuje go do GitHuba
// jako repository_dispatch (event_type: figma-library-publish).
// Figma nie pozwala ustawić nagłówka Authorization, dlatego potrzebny jest ten pośrednik.

export interface Env {
  FIGMA_PASSCODE: string; // ten sam passcode, który podajesz przy rejestracji webhooka w Figmie
  GITHUB_TOKEN: string; // fine-grained PAT: repo ds-storybook-pilot, Contents: read and write
  GITHUB_REPO: string; // np. KonradKolibski/ds-storybook-pilot
}

type LibraryItem = { key: string; name: string };

const LISTS = [
  'created_components',
  'modified_components',
  'deleted_components',
  'created_styles',
  'modified_styles',
  'deleted_styles',
  'created_variables',
  'modified_variables',
  'deleted_variables',
] as const;

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

const items = (v: unknown): LibraryItem[] =>
  Array.isArray(v)
    ? v.filter((x) => x && typeof x.key === 'string').map((x) => ({ key: String(x.key), name: String(x.name ?? '') }))
    : [];

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });

    let body: Record<string, unknown>;
    try {
      body = (await request.json()) as Record<string, unknown>;
    } catch {
      return new Response('Bad request', { status: 400 });
    }

    if (typeof body.passcode !== 'string' || !safeEqual(body.passcode, env.FIGMA_PASSCODE)) {
      return new Response('Forbidden', { status: 403 });
    }
    if (body.event_type === 'PING') return new Response('pong');
    if (body.event_type !== 'LIBRARY_PUBLISH') return new Response('ignored');

    // GitHub przyjmuje najwyżej 10 kluczy w client_payload, więc całość idzie pod jednym kluczem.
    const figma: Record<string, unknown> = {
      file_key: body.file_key,
      file_name: body.file_name,
      description: body.description ?? '',
      triggered_by: (body.triggered_by as { handle?: string } | undefined)?.handle ?? '',
      timestamp: body.timestamp,
    };
    for (const list of LISTS) figma[list] = items(body[list]);

    const res = await fetch(`https://api.github.com/repos/${env.GITHUB_REPO}/dispatches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.GITHUB_TOKEN}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'figma-library-publish-worker',
      },
      body: JSON.stringify({ event_type: 'figma-library-publish', client_payload: { figma } }),
    });

    if (!res.ok) return new Response(`GitHub error ${res.status}`, { status: 502 });
    return new Response('ok');
  },
};

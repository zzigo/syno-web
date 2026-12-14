/** Same-origin facade for the named internal sample packets. The upstream host stays server-side,
 *  so the anonymous review build never names or links to it. Only JSON manifests and audio bytes pass. */
interface Context { request: Request; params: { path?: string[] } }
const libraries: Record<string, { root: string; extensions: RegExp }> = {
  piano: { root: 'https://glip.zztt.org/lib/keys/piano/', extensions: /\.(json|mp3|ogg|wav)$/i },
  choir: { root: 'https://glip.zztt.org/lib/vocals/choir/', extensions: /\.(json|ogg|mp3|wav)$/i },
  bandoneon: { root: 'https://glip.zztt.org/lib/bandoneon/', extensions: /\.(json|ogg|mp3|wav)$/i },
};
const segment = /^[A-Za-z0-9_.-]+$/;
export async function onRequest({ request, params }: Context): Promise<Response> {
  if (request.method !== 'GET') return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET' } });
  const [name, ...rest] = params.path ?? [];
  const library = libraries[name];
  if (!library || !rest.length) return new Response('Not found', { status: 404 });
  if (rest.some(part => part === '.' || part === '..' || !segment.test(part))) return new Response('Not found', { status: 404 });
  if (!library.extensions.test(rest.at(-1)!)) return new Response('Not found', { status: 404 });
  try {
    const upstream = await fetch(library.root + rest.map(encodeURIComponent).join('/'), {
      headers: { Accept: request.headers.get('Accept') || '*/*' },
    });
    if (!upstream.ok || !upstream.body) return new Response('Sample unavailable', { status: 502 });
    const headers = new Headers();
    const type = upstream.headers.get('content-type');
    if (type) headers.set('Content-Type', type);
    headers.set('Cache-Control', 'public, max-age=604800');
    headers.set('X-Content-Type-Options', 'nosniff');
    return new Response(upstream.body, { status: 200, headers });
  } catch {
    return new Response('Sample unavailable', { status: 502 });
  }
}

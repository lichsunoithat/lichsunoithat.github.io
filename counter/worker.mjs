const origin = 'https://lichsunoithat.github.io';
const views = /^\/views(?:\/([a-z0-9]+(?:-[a-z0-9]+)*))?$/;

function reply(payload, status = 200) {
  return Response.json(payload, {
    status,
    headers: {
      'Access-Control-Allow-Origin': origin,
      'Cache-Control': 'no-store'
    }
  });
}

export default {
  async fetch(request, env) {
    const match = views.exec(new URL(request.url).pathname);
    if (!match) return reply({error: 'Not found'}, 404);
    const slug = match[1];
    if (slug && slug.length > 150) return reply({error: 'Invalid slug'}, 400);

    if (request.method === 'GET') {
      if (slug) {
        const row = await env.VIEWS.prepare('SELECT count FROM article_views WHERE slug = ?').bind(slug).first();
        return reply({count: row?.count ?? 0});
      }
      const {results} = await env.VIEWS.prepare('SELECT slug, count FROM article_views').all();
      return reply({counts: Object.fromEntries(results.map(row => [row.slug, row.count]))});
    }

    if (request.method !== 'POST' || !slug) return reply({error: 'Method not allowed'}, 405);
    if (request.headers.get('Origin') !== origin) return reply({error: 'Forbidden'}, 403);
    const updated = await env.VIEWS.prepare(
      'INSERT INTO article_views(slug, count) VALUES (?, 1) ON CONFLICT(slug) DO UPDATE SET count = count + 1 RETURNING count'
    ).bind(slug).first();
    return reply({count: updated.count});
  }
};

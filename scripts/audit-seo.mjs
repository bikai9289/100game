import { mkdir, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';

// HTTP/SSR evidence only. This cannot determine Google's index status.
const base = new URL(process.argv[2] ?? 'https://name100challenge.com');
const output = process.argv[3];
const timeoutMs = Number(process.env.SEO_AUDIT_TIMEOUT_MS ?? 30_000);
const text = (html) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function attrs(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)\s*=\s*["']([^"']*)["']/g)].map(
      ([, key, value]) => [key.toLowerCase(), value]
    )
  );
}
async function get(path) {
  const url = new URL(path, base);
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
    });
    return {
      url: url.href,
      finalUrl: response.url,
      status: response.status,
      xRobotsTag: response.headers.get('x-robots-tag'),
      html: await response.text(),
    };
  } catch (error) {
    return { url: url.href, error: error.message };
  }
}
function inspect(result) {
  if (!result.html) return result;
  const { html, ...request } = result;
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) =>
    attrs(tag)
  );
  const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].map(([tag]) => attrs(tag));
  const body = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const content = body.replace(
    /<(nav|header|footer)\b[^>]*>[\s\S]*?<\/\1>/gi,
    ''
  );
  const schemas = [
    ...html.matchAll(
      /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
    ),
  ].map(([, json]) => {
    try {
      return { valid: true, data: JSON.parse(json) };
    } catch {
      return { valid: false };
    }
  });
  return {
    ...request,
    title: text(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? ''),
    description: meta.find((m) => m.name === 'description')?.content,
    robots: meta.filter((m) => /^(robots|googlebot)$/i.test(m.name ?? '')),
    canonicals: links
      .filter((link) => link.rel === 'canonical')
      .map((link) => link.href),
    headings: [...body.matchAll(/<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi)].map(
      ([, level, title]) => ({ level: Number(level), text: text(title) })
    ),
    approximateWords: text(content).split(/\s+/).filter(Boolean).length,
    internalLinks: [
      ...new Set(
        [...body.matchAll(/<a\b[^>]*>/gi)]
          .map(([tag]) => attrs(tag).href)
          .filter(Boolean)
          .map((href) => new URL(href, request.finalUrl))
          .filter((url) => url.origin === base.origin)
          .map((url) => url.pathname + url.hash)
      ),
    ],
    schemas,
    bodyText: text(content),
  };
}
const robots = await get('/robots.txt');
const sitemap = await get('/sitemap.xml');
const paths = new Set([
  '/',
  '/men',
  '/answers',
  '/categories/scientists',
  '/categories/business',
]);
for (const [, loc] of (sitemap.html ?? '').matchAll(/<loc>([^<]+)<\/loc>/g)) {
  const url = new URL(loc);
  paths.add(url.pathname);
}
const pages = [];
const queue = [...paths];
await Promise.all(
  Array.from({ length: 3 }, async () => {
    while (queue.length) {
      const path = queue.shift();
      const page = inspect(await get(path));
      pages.push(page);
      console.log(
        JSON.stringify({
          path,
          status: page.status,
          canonical: page.canonicals,
          h1: page.headings?.filter((h) => h.level === 1),
          error: page.error,
        })
      );
    }
  })
);
const report = {
  checkedAt: new Date().toISOString(),
  base: base.origin,
  scope:
    'HTTP SSR only; not Google index status or rendered interaction verification',
  robots,
  sitemap,
  pages: pages.sort((a, b) => a.url.localeCompare(b.url)),
};
if (output) {
  await mkdir(dirname(output), { recursive: true });
  await writeFile(output, JSON.stringify(report, null, 2) + '\n');
  console.log(`Saved ${output}`);
}
if (
  robots.error ||
  robots.status !== 200 ||
  sitemap.error ||
  sitemap.status !== 200 ||
  pages.some(
    (page) =>
      page.error ||
      page.status !== 200 ||
      page.headings?.filter((heading) => heading.level === 1).length !== 1 ||
      page.canonicals?.length !== 1 ||
      page.schemas?.some((schema) => !schema.valid) ||
      page.robots?.some((meta) => /\bnoindex\b/i.test(meta.content ?? '')) ||
      /\bnoindex\b/i.test(page.xRobotsTag ?? '')
  )
) {
  process.exitCode = 1;
}

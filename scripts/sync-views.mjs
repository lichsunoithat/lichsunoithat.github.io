import fs from 'node:fs';
import path from 'node:path';

const NAMESPACE = 'lichsunoithat.github.io';
const ARTICLES_DIR = path.resolve('content/articles');
const OUTPUT_FILE = path.resolve('src/_data/viewCounts.json');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchCount(slug) {
  const url = `https://abacus.jasoncameron.dev/get/${NAMESPACE}/${encodeURIComponent(slug)}`;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
      if (res.status === 429) {
        await sleep(10500);
        continue;
      }
      if (!res.ok) return 0;
      const data = await res.json();
      return Number.isSafeInteger(data.value) && data.value > 0 ? data.value : 0;
    } catch {
      return 0;
    }
  }
  return 0;
}

async function main() {
  const files = fs.readdirSync(ARTICLES_DIR).filter((name) => name.endsWith('.json'));
  const slugs = files.map((file) => {
    const raw = JSON.parse(fs.readFileSync(path.join(ARTICLES_DIR, file), 'utf8'));
    return raw.slug || file.replace(/\.json$/, '');
  });

  const counts = {};
  const batchSize = 20;
  for (let i = 0; i < slugs.length; i += batchSize) {
    const batch = slugs.slice(i, i + batchSize);
    const results = await Promise.all(batch.map(async (slug) => [slug, await fetchCount(slug)]));
    for (const [slug, value] of results) {
      if (value > 0) counts[slug] = value;
    }
    if (i + batchSize < slugs.length) await sleep(10500);
  }

  fs.writeFileSync(OUTPUT_FILE, JSON.stringify(counts, null, 2) + '\n', 'utf8');
  console.log(`Synced views for ${Object.keys(counts).length}/${slugs.length} articles.`);
}

main().catch((err) => {
  console.warn('View sync skipped:', err.message);
});

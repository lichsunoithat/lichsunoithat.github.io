const NAMESPACE = 'lichsunoithat.github.io';
const CACHE_KEY = 'lsnt-views-cache';

async function abacusRequest(slug, action) {
  const url = `https://abacus.jasoncameron.dev/${action}/${NAMESPACE}/${encodeURIComponent(slug)}`;
  const response = await fetch(url, {
    method: 'GET',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error('Không lấy được lượt xem');
  const data = await response.json();
  return Number.isSafeInteger(data.value) && data.value >= 0 ? data.value : null;
}

function readCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

function writeCache(slug, count) {
  try {
    const cache = readCache();
    cache[slug] = count;
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {}
}

async function showArticleViews(node) {
  const slug = node.dataset.articleViews;
  const seenKey = 'lsnt-view:/' + slug;
  try {
    let seenAt = 0;
    try { seenAt = Number(sessionStorage.getItem(seenKey)); } catch {}
    const shouldCount = Date.now() - seenAt >= 30 * 60 * 1000;
    const count = await abacusRequest(slug, shouldCount ? 'hit' : 'get');
    if (shouldCount && count !== null) {
      try { sessionStorage.setItem(seenKey, String(Date.now())); } catch {}
    }
    if (count !== null) {
      writeCache(slug, count);
      node.querySelector('span').textContent = count.toLocaleString('vi-VN');
      node.hidden = false;
    }
  } catch {
    // A failed counter never interferes with reading the article.
  }
}

async function refreshRanking(container) {
  const candidates = document.getElementById('popular-candidates');
  if (!candidates) return;

  const cache = readCache();
  const cards = [...candidates.content.children];
  const initialTop = [...container.children]
    .map((el) => el.dataset.viewSlug || el.getAttribute('href')?.split('/').filter(Boolean).pop())
    .filter(Boolean);

  const probeSlugs = [...new Set([
    ...initialTop,
    ...Object.keys(cache),
    ...cards.slice(0, 8).map((c) => c.dataset.viewSlug)
  ])].slice(0, 14);

  const liveCounts = { ...cache };
  await Promise.all(probeSlugs.map(async (slug) => {
    try {
      const count = await abacusRequest(slug, 'get');
      if (count !== null && count > 0) {
        liveCounts[slug] = count;
        writeCache(slug, count);
      }
    } catch {}
  }));

  const ranked = cards
    .map((card) => {
      const slug = card.dataset.viewSlug;
      const seed = Number(card.dataset.seedViews || 0);
      const count = Math.max(liveCounts[slug] || 0, seed);
      return { card, slug, count };
    })
    .filter((item) => item.count > 0)
    .sort((left, right) => right.count - left.count)
    .slice(0, 4);

  if (!ranked.length) return;

  container.replaceChildren(...ranked.map(({ card, count }) => {
    const clone = card.firstElementChild.cloneNode(true);
    const meta = clone.querySelector('.post-card__text small');
    if (meta) {
      const base = meta.textContent.split(' · ')[0];
      meta.textContent = `${base} · ${count.toLocaleString('vi-VN')} lượt xem`;
    }
    return clone;
  }));
}

const ranking = document.querySelector('[data-popular]');
const article = document.querySelector('[data-article-views]');
if (ranking) void refreshRanking(ranking);
if (article) void showArticleViews(article);

async function readViews(node, path = '', method = 'GET') {
  const endpoint = new URL(node.dataset.endpoint);
  endpoint.pathname = endpoint.pathname.replace(/\/$/, '') + '/views' + path;
  const response = await fetch(endpoint, {
    method,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    signal: AbortSignal.timeout(6000)
  });
  if (!response.ok) throw new Error('Không lấy được lượt xem');
  return response.json();
}

async function showRanking(container) {
  const status = document.getElementById('popular-status');
  const candidates = document.getElementById('popular-candidates');
  try {
    const {counts} = await readViews(container);
    const ranked = [...candidates.content.children]
      .map(card => ({card, count: counts[card.dataset.viewSlug]}))
      .filter(({count}) => Number.isSafeInteger(count) && count > 0)
      .sort((left, right) => right.count - left.count)
      .slice(0, 4);
    for (const {card} of ranked) container.append(card.firstElementChild.cloneNode(true));
    status.hidden = ranked.length > 0;
    status.textContent = 'Chưa có số liệu lượt xem để xếp hạng.';
  } catch {
    status.textContent = 'Tạm thời chưa tải được lượt xem.';
  }
}

async function showArticleViews(node) {
  const path = '/' + encodeURIComponent(node.dataset.articleViews);
  const key = 'lsnt-view:' + path;
  try {
    let seenAt = 0;
    try { seenAt = Number(sessionStorage.getItem(key)); } catch {}
    const shouldCount = Date.now() - seenAt >= 30 * 60 * 1000;
    const {count} = await readViews(node, path, shouldCount ? 'POST' : 'GET');
    if (shouldCount) {
      try { sessionStorage.setItem(key, String(Date.now())); } catch {}
    }
    if (Number.isSafeInteger(count) && count >= 0) {
      node.querySelector('span').textContent = count.toLocaleString('vi-VN');
      node.hidden = false;
    }
  } catch {
    // A failed counter never interferes with reading the article.
  }
}

const ranking = document.querySelector('[data-popular]');
const article = document.querySelector('[data-article-views]');
if (ranking) void showRanking(ranking);
if (article) void showArticleViews(article);

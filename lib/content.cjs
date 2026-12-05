const fs = require('node:fs');
const path = require('node:path');
function records(folder) {
  const directory = path.join(__dirname, '../content', folder);
  const seen = new Set();
  return fs.readdirSync(directory).filter(name => name.endsWith('.json')).map(name => {
    const item = JSON.parse(fs.readFileSync(path.join(directory, name), 'utf8'));
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.slug) || seen.has(item.slug) || !item.title)
      throw new Error('Tiêu đề hoặc slug không hợp lệ: ' + name);
    seen.add(item.slug);
    return item;
  }).sort((a,b) => (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title, 'vi'));
}
function categories() {
  const list = records('categories');
  if (list.some(item => ['admin','bai-viet','webp','assets','pagefind','tra-cuu','so-sanh','ve-chung-toi'].includes(item.slug)))
    throw new Error('Slug danh mục trùng với trang hệ thống.');
  return list;
}
function articles() {
  const ids = new Set(categories().map(item => item.slug));
  return records('articles').map(item => {
    const categories = [...new Set(item.categories || [item.section])];
    if (!categories.length || categories.some(id => !ids.has(id)))
      throw new Error('Cần chọn danh mục hợp lệ cho ' + item.slug);
    const section = item.section || 'bai-viet';
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(section))
      throw new Error('Đường dẫn không hợp lệ: ' + item.slug);
    const published = item.published || item.modified;
    return validateArticle({...item, categories, section, published, description: item.description || item.intro});
  }).sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));
}
function validateArticle(item) {
    for (const source of item.sources || []) {
      if (!/^https?:\/\//i.test(source.url)) throw new Error('URL nguồn không hợp lệ: ' + item.slug);
    }
    return item;
}
module.exports = { articles, categories };

module.exports = function(config) {
  const markdown = require('markdown-it')({html:false});
  const fs = require('node:fs');
  const imageAltPath = require('node:path').join(__dirname, 'src/_data/imageAlt.json');
  let imageAlternatives;
  config.on('eleventy.before', () => {
    const {images} = JSON.parse(fs.readFileSync(imageAltPath, 'utf8'));
    imageAlternatives = new Map((images || []).map(({image, alt}) => [image, alt || '']));
  });
  config.addFilter('imageAlt', (url, fallback) => imageAlternatives.get(url) ?? fallback ?? '');
  const renderImage = markdown.renderer.rules.image;
  markdown.renderer.rules.image = (tokens, index, options, env, renderer) => {
    const token = tokens[index];
    const alt = imageAlternatives.get(token.attrGet('src'));
    if (alt !== undefined) token.children = [{type:'text', content:alt}];
    return renderImage(tokens, index, options, env, renderer);
  };
  config.addWatchTarget('content');
  config.addGlobalData('viewEndpoint', () => process.env.VIEW_ENDPOINT || '');
  config.addFilter('topicArticles', (articles, slug) => articles
    .filter((article) => article.categories.includes(slug)).slice(0, 4));
  config.addFilter('articleExcerpt', (body) => {
    const tokens = markdown.parse(body || '', {});
    const firstParagraph = tokens.findIndex((token) => token.type === 'paragraph_open');
    if (firstParagraph === -1) return '';
    const text = tokens[firstParagraph + 1].children
      .filter((token) => ['text', 'code_inline', 'softbreak', 'hardbreak'].includes(token.type))
      .map((token) => token.type.endsWith('break') ? ' ' : token.content)
      .join('').trim();
    if (!text) return '';
    const words = text.split(/\s+/);
    return words.length > 25 ? words.slice(0, 25).join(' ') + '…' : text;
  });
  config.addFilter('mostViewed', (articles) => articles
    .filter((article) => Number.isSafeInteger(article.views) && article.views > 0)
    .sort((a, b) => b.views - a.views)
    .slice(0, 4));

  config.addPassthroughCopy({"node_modules/@fontsource/playfair-display/files/playfair-display-*-400-normal.woff2":"assets/fonts"});
  config.addPassthroughCopy({"node_modules/@fontsource/playfair-display/LICENSE":"assets/fonts/playfair-display-LICENSE"});
  config.addFilter('sidebarGroups', (articles, current) => {
    const others = articles.filter(article => article.slug !== current.slug);
    return [
      {title:'Bài viết cùng chủ đề', posts:others.filter(article => article.categories.some(category => current.categories.includes(category))).slice(0,4)},
      {title:'Bài viết mới nhất', posts:others.slice(0,4)}
    ];
  });
  config.addFilter('markdown', text => markdown.render(text || ''));
  config.addFilter('articleSchema', (a, site, url) => {
    const link = site.base + url;
    const author = {'@type':'Organization',name:'Ban Biên tập Lịch Sử Nội Thất',url:site.base+'/ve-chung-toi/'};
    const graph = [{'@type':'TechArticle', headline:a.title, author, dateModified:a.modified, datePublished:a.published, url:link, inLanguage:'vi'}];
    if (a.dataset) graph.push({'@type':'Dataset',name:a.dataset,description:a.dataset,creator:author,url:link});
    graph.push({'@type':'BreadcrumbList',itemListElement:[
      ['Trang chủ',site.base+'/'],[site.nav[a.categories[0]],site.base+'/'+a.categories[0]+'/'],[a.title,link]
    ].map(([name,item],index)=>({'@type':'ListItem',position:index+1,name,item}))});
    return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
  });
  config.addPassthroughCopy("src/assets");
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/files/lexend-{latin,vietnamese}-400-normal.woff2":"assets/fonts"});
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/LICENSE":"assets/fonts/LICENSE"});
  return {dir:{input:"src",output:"_site"}};
};

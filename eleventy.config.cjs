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
    token.attrSet('loading', 'lazy');
    token.attrSet('decoding', 'async');
    for (const [key, value] of Object.entries(imageAttributes(token.attrGet('src'), 'body'))) token.attrSet(key, String(value));
    return renderImage(tokens, index, options, env, renderer);
  };
  const localImages = {
    'studiolo-gubbio': [600, 480, 360], 'contemporary-luxury': [1200, 670, 480],
    'compact-hpl': [800, 400, 400], 'go-veneer': [800, 400, 400],
    'pergo': [800, 400, 400], 'polytec': [800, 400, 400],
    'tam-cdf': [800, 400, 400], 'tam-laminate-hpl': [800, 400, 400],
    'phong-cach-brutalism-trong-noi-that': [800, 600, 400],
    'phong-cach-classic': [800, 600, 400],
    'phong-cach-indochine': [800, 600, 400],
    'atelier-wood-duong-gia-decor': [800, 600, 400],
    'be-mat-phu-van-cong-nghiep': [800, 600, 400],
    'blum-ao-tien-hoa-co-khi-phu-kien-chuyen-dong-tu-bep': [800, 600, 400],
    'bong-khoang-vach-tran-noi-that': [800, 600, 400],
    'bong-tach-lop-delamination-canh-dan-pur-eva': [800, 600, 400],
    'book-match-veneer-nu-ghep-doi-xung': [800, 600, 400],
    'breton-y-cong-nghe-rung-ep-chan-khong-da-thach-anh': [800, 600, 400],
    'cac-loai-go-cong-nghiep': [800, 600, 400],
    'cac-loai-san-go-pho-bien': [800, 600, 400],
    'chon-plywood-mdf-hay-hdf-lam-van-nen-phu-veneer': [800, 600, 400],
    'chung-nhan-global-greentag-level-a-la-gi': [800, 600, 400],
    'compact-uniflex-fmcorp': [800, 600, 400],
    'da-boc-noi-that': [800, 600, 400],
    'da-nhan-tao-khong-chua-silica-xenolith': [800, 600, 400],
    'da-nhan-tao': [800, 600, 400],
    'da-nung-ket': [800, 600, 400],
    'da-terrazzo-lich-su-tai-che-vun-da-venice': [800, 600, 400],
    'da-thach-anh-nhan-tao-engineered-quartz-cau-truc-90-cot-lieu': [800, 600, 400],
    'dat-set-trat-tuong-noi-that': [800, 600, 400],
    'dau-lau-go': [800, 600, 400],
    'dong-dong-thau-noi-that': [800, 600, 400],
    'gach-men-gom-thu-cong': [800, 600, 400],
    'kinh-gan-kinh-soc-noi-that': [800, 600, 400],
    'lich-su-ra-doi-cua-tam-laminate': [800, 600, 400]
  };
  const escape = markdown.utils.escapeHtml;
  const imageAttributes = (url, placement) => {
    const key = /^\/assets\/images\/([a-z0-9-]+)\.webp$/.exec(url)?.[1];
    if (!key || !Object.hasOwn(localImages, key)) return {};
    const [width, height, small] = localImages[key];
    return {
      width, height,
      srcset: `/assets/images/${key}-${small}.webp ${small}w, ${url} ${width}w`,
      sizes: placement === 'card' ? '(max-width: 640px) 92vw, (max-width: 1024px) 45vw, 22vw' : '(max-width: 640px) 92vw, 750px'
    };
  };
  config.addFilter('responsiveImage', (src, alt, placement) => {
    const attributes = {src, alt: alt || '', decoding: 'async', ...imageAttributes(src, placement)};
    if (placement === 'card') attributes.loading = 'lazy';
    return '<img ' + Object.entries(attributes).map(([key, value]) => `${key}="${escape(String(value))}"`).join(' ') + '>';
  });
  config.addFilter('catalog', articles => JSON.stringify(articles.map(({title,description,section,slug}) => ({title,description,url:'/'+section+'/'+slug+'/'}))));
  markdown.enable('table');
  markdown.renderer.rules.table_open = () => '<div class="table-scroll" tabindex="0" role="region" aria-label="Bảng dữ liệu"><table>';
  markdown.renderer.rules.table_close = () => '</table></div>';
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

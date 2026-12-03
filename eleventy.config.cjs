module.exports = function(config) {
  const markdown = require('markdown-it')({html:false});
  config.addWatchTarget('content');
  config.addFilter('markdown', text => markdown.render(text || ''));
  config.addFilter('articleSchema', (a, site, url) => {
    const link = site.base + url;
    const author = {'@type':'Organization',name:'Ban Biên tập Lịch Sử Nội Thất',url:site.base+'/ve-chung-toi/'};
    const graph = [{'@type':'TechArticle', headline:a.title, author, dateModified:a.modified, url:link, inLanguage:'vi'}];
    if (a.dataset) graph.push({'@type':'Dataset',name:a.dataset,description:a.dataset,creator:author,url:link});
    graph.push({'@type':'BreadcrumbList',itemListElement:[
      ['Trang chủ',site.base+'/'],[site.nav[a.section],site.base+'/'+a.section+'/'],[a.title,link]
    ].map(([name,item],index)=>({'@type':'ListItem',position:index+1,name,item}))});
    return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c');
  });
  config.addPassthroughCopy("src/assets");
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/files/lexend-{latin,vietnamese}-400-normal.woff2":"assets/fonts"});
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/LICENSE":"assets/fonts/LICENSE"});
  return {dir:{input:"src",output:"_site"}};
};

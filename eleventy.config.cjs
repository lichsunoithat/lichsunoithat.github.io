module.exports = function(config) {
  config.addPassthroughCopy("src/assets");
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/files/lexend-{latin,vietnamese}-400-normal.woff2":"assets/fonts"});
  config.addPassthroughCopy({"node_modules/@fontsource/lexend/LICENSE":"assets/fonts/LICENSE"});
  return {dir:{input:"src",output:"_site"}};
};

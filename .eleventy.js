const path = require("node:path");

module.exports = function (eleventyConfig) {
  // Copy static assets into the generated website.
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // Rebuild when an asset changes during local development.
  eleventyConfig.addWatchTarget("src/assets");

  // Publish at the root of the custom domain.
  const pathPrefix = process.env.ELEVENTY_PATH_PREFIX || "/";

  eleventyConfig.addCollection("projects", (collectionApi) => {
    return collectionApi
      .getFilteredByTag("project")
      .sort((a, b) => (a.data.order || 999) - (b.data.order || 999));
  });

  return {
    pathPrefix,
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site"
    },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html"]
  };
};

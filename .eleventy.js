const path = require("node:path");

module.exports = function (eleventyConfig) {
  // Copy static assets into the generated website.
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });

  // Rebuild when an asset changes during local development.
  eleventyConfig.addWatchTarget("src/assets");

  // GitHub Pages project sites live at /REPOSITORY-NAME/.
  // User/organization sites (owner.github.io) live at /.
  // Set ELEVENTY_PATH_PREFIX="/" when using a custom domain on a project repo.
  const repositoryName = (process.env.GITHUB_REPOSITORY || "").split("/")[1] || "";
  const isUserOrOrgSite = repositoryName.endsWith(".github.io");
  const pathPrefix = process.env.ELEVENTY_PATH_PREFIX ||
    (repositoryName && !isUserOrOrgSite ? `/${repositoryName}/` : "/");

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

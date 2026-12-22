module.exports = function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets" });
  eleventyConfig.addPassthroughCopy({
  "src/sitemap.xml": "sitemap.xml"
});
  eleventyConfig.addWatchTarget("src/assets");

  eleventyConfig.addCollection("projects", (api) =>
    api.getFilteredByTag("project")
      .sort((a, b) => (a.data.order || 999) - (b.data.order || 999))
  );

  eleventyConfig.addCollection("members", (api) =>
    api.getFilteredByTag("member")
      // New profiles default to draft. Profiles without siteStatus retain
      // their existing visibility so unfinished legacy files are not changed.
      .filter((member) => !member.data.siteStatus || member.data.siteStatus === "published")
      .sort((a, b) => (a.data.order || 999) - (b.data.order || 999))
  );

  eleventyConfig.addCollection("journal", (api) =>
    api.getFilteredByTag("journal")
      .sort((a, b) => String(a.data.date || "").localeCompare(String(b.data.date || "")))
  );

  eleventyConfig.addFilter("membersInDepartment", (members, slug) =>
    (members || []).filter((member) =>
      (member.data.departmentSlugs || []).includes(slug)
    )
  );

  return {
    pathPrefix: process.env.ELEVENTY_PATH_PREFIX || "/",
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

module.exports = {
  eleventyComputed: {
    // Profiles marked draft must not produce a public detail page.
    // Profiles without siteStatus retain legacy behavior.
    permalink: (data) => {
      if (!Array.isArray(data.tags) || !data.tags.includes("member")) {
        return false;
      }

      if (data.siteStatus === "draft") {
        return false;
      }

      return `/collective/${data.slug}/index.html`;
    },

    // Keep drafts out of all automatic Eleventy tag collections too.
    eleventyExcludeFromCollections: (data) => {
      return !Array.isArray(data.tags)
        || !data.tags.includes("member")
        || data.siteStatus === "draft";
    }
  }
};
